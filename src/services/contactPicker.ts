import { Contact, ContactField, getPermissionsAsync, requestPermissionsAsync } from 'expo-contacts';
import { Platform } from 'react-native';

import { extractContactChoice, type PickedContact } from '../core/contact';
import { notify } from '../core/dialog';

/**
 * Cihazın sistem rehber seçicisini açar; kullanıcı kişi seçerse ad ve temizlenmiş telefonu döner.
 * İptal edilirse ya da izin verilmezse null döner.
 */
export async function pickPhoneContact(): Promise<PickedContact | null> {
  if (Platform.OS === 'web') {
    notify('Rehber desteklenmiyor', 'Rehberden seçim yalnız telefonda çalışır.');
    return null;
  }

  try {
    let perm = await getPermissionsAsync();
    if (perm.status !== 'granted') {
      perm = await requestPermissionsAsync();
    }
    if (perm.status !== 'granted') {
      notify(
        'Rehber izni gerekli',
        'Rehberden tek dokunuşla müşteri seçebilmek için uygulama ayarlarından rehber iznine izin vermelisin.',
      );
      return null;
    }

    const picked = await Contact.presentPicker();
    if (!picked) return null;

    const details = await picked.getDetails([
      ContactField.FULL_NAME,
      ContactField.GIVEN_NAME,
      ContactField.FAMILY_NAME,
      ContactField.PHONES,
    ]);

    const choice = extractContactChoice(details);
    if (!choice.name && !choice.phone) {
      notify('Bilgi bulunamadı', 'Seçilen kişide ad ya da telefon numarası bulunamadı.');
      return null;
    }
    if (!choice.phone) {
      notify('Telefon numarası yok', `${choice.name} kişisinde kayıtlı telefon numarası yok; numarayı elle girebilirsin.`);
    }
    return choice;
  } catch {
    notify('Rehber açılamadı', 'Telefon rehberi şu an açılamadı. Bilgileri elle girebilirsin.');
    return null;
  }
}
