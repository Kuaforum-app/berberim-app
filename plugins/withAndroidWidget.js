const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
  withStringsXml,
} = require('expo/config-plugins');

const TEMPLATE_ROOT = path.join(__dirname, 'android-widget');

const FILE_MAP = [
  ['TodayWidgetProvider.kt', 'java/app/hadibakima/isletme/widget/TodayWidgetProvider.kt'],
  ['WidgetBridgeModule.kt', 'java/app/hadibakima/isletme/widget/WidgetBridgeModule.kt'],
  ['WidgetBridgePackage.kt', 'java/app/hadibakima/isletme/widget/WidgetBridgePackage.kt'],
  ['widget_bg.xml', 'res/drawable/widget_bg.xml'],
  ['widget_pill_pending.xml', 'res/drawable/widget_pill_pending.xml'],
  ['widget_pill_time.xml', 'res/drawable/widget_pill_time.xml'],
  ['widget_today.xml', 'res/layout/widget_today.xml'],
  ['today_widget_info.xml', 'res/xml/today_widget_info.xml'],
];

/**
 * expo prebuild sırasında Android ana ekran widget dosyalarını, receiver tanımını,
 * string kaynaklarını ve React Native WidgetBridgePackage kaydını kalıcı tutar.
 */
module.exports = function withAndroidWidget(config) {
  config = withStringsXml(config, (mod) => {
    const items = mod.modResults.resources.string ?? [];
    const ensure = (name, value) => {
      const existing = items.find((item) => item.$?.name === name);
      if (existing) existing._ = value;
      else items.push({ $: { name }, _: value });
    };
    ensure('widget_today_label', 'HadiBakıma · Bugün');
    ensure('widget_today_description', 'Sıradaki randevu, bugün kalanlar ve bekleyen istekler');
    mod.modResults.resources.string = items;
    return mod;
  });

  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (!app) return mod;
    app.receiver = app.receiver ?? [];
    const already = app.receiver.some((r) => r.$?.['android:name'] === '.widget.TodayWidgetProvider');
    if (!already) {
      app.receiver.push({
        $: {
          'android:name': '.widget.TodayWidgetProvider',
          'android:exported': 'true',
          'android:label': '@string/widget_today_label',
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }],
          },
        ],
        'meta-data': [
          {
            $: {
              'android:name': 'android.appwidget.provider',
              'android:resource': '@xml/today_widget_info',
            },
          },
        ],
      });
    }
    return mod;
  });

  config = withMainApplication(config, (mod) => {
    const registration = '          add(app.hadibakima.isletme.widget.WidgetBridgePackage())';
    if (!mod.modResults.contents.includes('WidgetBridgePackage')) {
      mod.modResults.contents = mod.modResults.contents.replace(
        /(PackageList\(this\)\.packages\.apply\s*\{)/,
        `$1\n${registration}`,
      );
    }
    return mod;
  });

  config = withDangerousMod(config, [
    'android',
    (mod) => {
      const mainDir = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main');
      for (const [srcName, relTarget] of FILE_MAP) {
        const srcPath = path.join(TEMPLATE_ROOT, srcName);
        const dstPath = path.join(mainDir, relTarget);
        fs.mkdirSync(path.dirname(dstPath), { recursive: true });
        fs.copyFileSync(srcPath, dstPath);
      }
      return mod;
    },
  ]);

  return config;
};
