import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG } from './linkGenerator';
import { buildAndroidProjectFiles } from './androidProject';

test('buildAndroidProjectFiles generates full Android Studio structure', () => {
  const files = buildAndroidProjectFiles(DEFAULT_CONFIG);
  const paths = new Set(files.map((f) => f.path));

  const required = [
    'settings.gradle.kts',
    'build.gradle.kts',
    'gradle.properties',
    'gradle/wrapper/gradle-wrapper.properties',
    'app/build.gradle.kts',
    'app/src/main/AndroidManifest.xml',
    'app/src/main/res/values/strings.xml',
    'app/src/main/res/values/themes.xml',
    'app/src/main/java/ru/zverki/app/LinkGenerator.kt',
    'app/src/main/java/ru/zverki/app/CyclePreferences.kt',
    'app/src/main/java/ru/zverki/app/TimerNotificationService.kt',
    'app/src/main/java/ru/zverki/app/ui/theme/Theme.kt',
    'app/src/main/java/ru/zverki/app/MainActivity.kt',
    'README.md',
  ];

  for (const path of required) {
    assert.equal(paths.has(path), true, `Missing required file: ${path}`);
  }
});

test('generated Kotlin and Manifest files reflect user configuration safely', () => {
  const files = buildAndroidProjectFiles({
    ...DEFAULT_CONFIG,
    intervalSeconds: 15,
    utmCampaign: 'custom_camp',
    targetPackage: 'com.yandex.browser',
  });

  const manifest = files.find((f) => f.path === 'app/src/main/AndroidManifest.xml')!;
  assert.ok(manifest.content.includes('android:name="com.yandex.browser"'));

  const linkGen = files.find((f) => f.path.endsWith('LinkGenerator.kt'))!;
  assert.ok(linkGen.content.includes('val intervalSeconds: Int = 15'));
  assert.ok(linkGen.content.includes('val utmCampaign: String = "custom_camp"'));
  assert.ok(linkGen.content.includes('val targetPackage: String = "com.yandex.browser"'));

  const mainActivity = files.find((f) => f.path.endsWith('MainActivity.kt'))!;
  assert.ok(mainActivity.content.includes('${usedCodes.size}'), 'Kotlin string interpolation should be intact');
  assert.ok(!mainActivity.content.includes('\\${'), 'No stray backslash before Kotlin interpolation');
  assert.ok(mainActivity.content.includes('NavigationBar('), 'Bottom navigation should be used instead of top TabRow');
  assert.ok(!mainActivity.content.includes('TabRow('), 'Top TabRow should be removed to match minimalist layout');
  assert.ok(mainActivity.content.includes('Создать одну ссылку'), 'Button copy should match reference screen');
  assert.ok(mainActivity.content.includes('formatShortCode(latestEntry.petCode)'), 'Short code formatting should be applied');
});
