import type { CycleConfig } from './linkGenerator';

export interface ProjectFile {
  path: string;
  label: string;
  language: 'kotlin' | 'xml' | 'properties' | 'markdown';
  description: string;
  content: string;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function getGradleAndManifestFiles(config: CycleConfig): ProjectFile[] {
  const pkg = config.targetPackage.trim() || 'ru.beru.android';

  return [
    {
      path: 'settings.gradle.kts',
      label: 'settings.gradle.kts',
      language: 'kotlin',
      description: 'Название проекта и репозитории Gradle',
      content: `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "Zverki"
include(":app")
`,
    },
    {
      path: 'build.gradle.kts',
      label: 'build.gradle.kts',
      language: 'kotlin',
      description: 'Корневые плагины Android и Kotlin',
      content: `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
}
`,
    },
    {
      path: 'gradle.properties',
      label: 'gradle.properties',
      language: 'properties',
      description: 'Параметры сборки AndroidX и JVM',
      content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
    },
    {
      path: 'gradle/wrapper/gradle-wrapper.properties',
      label: 'gradle-wrapper.properties',
      language: 'properties',
      description: 'Версия Gradle Wrapper для Android Studio',
      content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.10.2-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
    },
    {
      path: 'app/build.gradle.kts',
      label: 'app/build.gradle.kts',
      language: 'kotlin',
      description: 'Зависимости модуля, Compose и версии SDK',
      content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "ru.zverki.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "ru.zverki.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        vectorDrawables {
            useSupportLibrary = true
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.10.01")
    implementation(composeBom)
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    debugImplementation("androidx.compose.ui:ui-tooling")
}
`,
    },
    {
      path: 'app/proguard-rules.pro',
      label: 'proguard-rules.pro',
      language: 'properties',
      description: 'Базовые правила R8/ProGuard',
      content: `-keepattributes *Annotation*
-keep class ru.zverki.app.** { *; }
`,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      label: 'AndroidManifest.xml',
      language: 'xml',
      description: 'Разрешения, запросы пакетов и компоненты приложения',
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />

    <queries>
        <package android:name="${escapeXml(pkg)}" />
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="https" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.Zverki">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:theme="@style/Theme.Zverki">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".TimerNotificationService"
            android:exported="false"
            android:foregroundServiceType="dataSync" />
    </application>
</manifest>
`,
    },
    {
      path: 'app/src/main/res/values/strings.xml',
      label: 'strings.xml',
      language: 'xml',
      description: 'Локализованные строки интерфейса',
      content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Зверьки</string>
    <string name="channel_name">Таймер цикла</string>
    <string name="channel_desc">Показывает прогресс и кнопку остановки цикла ссылок</string>
    <string name="action_stop">Остановить</string>
    <string name="action_next">Открыть сейчас</string>
</resources>
`,
    },
    {
      path: 'app/src/main/res/values/themes.xml',
      label: 'themes.xml',
      language: 'xml',
      description: 'Базовая тема Android окна',
      content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.Zverki" parent="android:Theme.Material.Light.NoActionBar">
        <item name="android:statusBarColor">#F6F5F9</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
    </style>
</resources>
`,
    },
  ];
}
