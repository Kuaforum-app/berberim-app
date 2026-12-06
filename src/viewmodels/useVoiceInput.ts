import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useEffect, useRef, useState } from 'react';

import { notify } from '../core/dialog';

/**
 * Mikrofonla tek seferlik Türkçe dikte. Cihazda tanıma servisi yoksa `available` false döner;
 * ekran düğmeyi hiç göstermez. Sonuç (final) gelince `onResult` bir kez çağrılır — kayıt YAPILMAZ,
 * yalnız form doldurulur.
 */
export type VoiceInputStatus = 'idle' | 'listening' | 'error';

/**
 * Cihazda konuşma tanıma servisi var mı? Ekranlar mikrofon düğmesini buna göre gösterir;
 * servis çağrısı ekranda değil burada yapılır (tanıma yoksa düğme hiç görünmez).
 */
export function isVoiceAvailable(): boolean {
  try {
    return ExpoSpeechRecognitionModule.isRecognitionAvailable();
  } catch {
    return false;
  }
}

export interface VoiceInput {
  /** Cihazda konuşma tanıma var mı (yoksa düğme gizlenir). */
  available: boolean;
  status: VoiceInputStatus;
  listening: boolean;
  /** Canlı (ara) metin; dinlerken gösterilir. */
  transcript: string;
  /** Son duyulan cümle; dinleme bitince "Duyduğum: ..." satırında kalır. */
  heard: string;
  /** Son dinlemede hiçbir şey anlaşılmadı. */
  missed: boolean;
  start: () => void;
  stop: () => void;
}

export function useVoiceInput(onResult: (text: string) => void): VoiceInput {
  const [status, setStatus] = useState<VoiceInputStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [heard, setHeard] = useState('');
  /** Son dinlemede hiçbir şey anlaşılmadıysa true; yeni dinlemede sıfırlanır. */
  const [missed, setMissed] = useState(false);
  const [available] = useState(isVoiceAvailable);

  const resultRef = useRef(onResult);
  useEffect(() => {
    resultRef.current = onResult;
  }, [onResult]);
  const latestRef = useRef('');
  const aliveRef = useRef(true);
  /**
   * Tanıma olayları uygulama genelinde yayınlanır; aynı anda birden çok ekranda bu hook açık olabilir
   * (Bugün'deki pencere + randevu formu). Yalnız dinlemeyi BU örnek başlattıysa olaylara tepki ver;
   * yoksa formda konuşunca arkadaki Bugün de formu yeniden açıyordu (üst üste sayfalar).
   */
  const ownsRef = useRef(false);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        /* tanıma zaten kapalı */
      }
    };
  }, []);

  const start = useCallback(() => {
    void (async () => {
      try {
        let perm = await ExpoSpeechRecognitionModule.getPermissionsAsync();
        if (!perm.granted) perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!perm.granted) {
          notify('Mikrofon izni', "Mikrofon izni verilmedi; Ayarlar'dan açabilirsin.");
          return;
        }
        latestRef.current = '';
        ownsRef.current = true;
        setTranscript('');
        setHeard('');
        setMissed(false);
        setStatus('listening');
        ExpoSpeechRecognitionModule.start({
          lang: 'tr-TR',
          interimResults: true,
          continuous: false,
          addsPunctuation: false,
        });
      } catch {
        setStatus('error');
        notify('Sesle doldur', 'Ses tanıma başlatılamadı; tekrar dene.');
      }
    })();
  }, []);

  const stop = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      setStatus('idle');
    }
  }, []);

  useSpeechRecognitionEvent('result', (e) => {
    if (!ownsRef.current) return;
    const text = e.results?.[0]?.transcript ?? '';
    if (!text) return;
    latestRef.current = text;
    setTranscript(text);
  });

  useSpeechRecognitionEvent('end', () => {
    if (!ownsRef.current) return;
    ownsRef.current = false;
    const text = latestRef.current.trim();
    if (!aliveRef.current) return;
    setStatus('idle');
    if (text) {
      setHeard(text);
      resultRef.current(text);
    } else {
      setMissed(true);
    }
  });

  useSpeechRecognitionEvent('error', (e) => {
    if (!ownsRef.current) return;
    if (!aliveRef.current) return;
    setStatus('error');
    if (e.error !== 'aborted') setMissed(true);
    // Kullanıcı kendisi bitirdiyse ya da hiç konuşmadıysa uyarı gösterme.
    if (e.error !== 'aborted' && e.error !== 'no-speech' && e.error !== 'speech-timeout') {
      notify('Sesle doldur', 'Ses anlaşılamadı; tekrar deneyebilirsin.');
    }
  });

  return { available, status, listening: status === 'listening', transcript, heard, missed, start, stop };
}
