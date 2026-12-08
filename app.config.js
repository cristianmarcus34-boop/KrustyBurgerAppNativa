// app.config.js
module.exports = ({ config }) => {
    const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();

    if (!googleMapsApiKey) {
        console.warn(
            '⚠️ EXPO_PUBLIC_GOOGLE_MAPS_API_KEY no está definida. Los mapas no van a funcionar en esta build.'
        );
    }

    return {
        ...config,
        name: 'KrustyBurger',
        slug: 'KrustyBurger',
        version: '1.0.8',
        scheme: 'krustyburger',
        orientation: 'default',
        icon: './assets/icon.png',
        userInterfaceStyle: 'automatic',
        ios: {
            supportsTablet: true,
            bundleIdentifier: 'com.agenciapowa.KrustyBurger',
            infoPlist: {
                NSCameraUsageDescription: 'KrustyBurger necesita acceso a la cámara para escanear códigos QR y cupones.',
                NSPhotoLibraryUsageDescription: 'KrustyBurger necesita acceso a tus fotos para subir imágenes.',
                NSLocationWhenInUseUsageDescription: 'KrustyBurger necesita tu ubicación para el seguimiento de pedidos.',
                NSLocationAlwaysUsageDescription: 'KrustyBurger necesita tu ubicación para el seguimiento de pedidos en tiempo real.',
                UISupportedInterfaceOrientations: ['UIInterfaceOrientationPortrait'],
                'UISupportedInterfaceOrientations~ipad': ['UIInterfaceOrientationPortrait'],
                UIBackgroundModes: ['location', 'fetch', 'remote-notification'],
            },
            config: {
                ...config.ios?.config,
                googleMapsApiKey: googleMapsApiKey || '',
            },
        },
        android: {
            adaptiveIcon: {
                backgroundColor: '#FF6600',
                foregroundImage: './assets/android-icon-foreground.png',
                backgroundImage: './assets/android-icon-background.png',
                monochromeImage: './assets/android-icon-monochrome.png',
            },
            versionCode: 31,
            predictiveBackGestureEnabled: false,
            googleServicesFile: './google-services.json',
            package: 'com.agenciapowa.KrustyBurger',
            blockedPermissions: [
                'android.permission.READ_MEDIA_IMAGES',
                'android.permission.READ_MEDIA_VIDEO',
                'android.permission.READ_MEDIA_AUDIO',
                'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
                'android.permission.READ_EXTERNAL_STORAGE',
                'android.permission.WRITE_EXTERNAL_STORAGE',
                'android.permission.RECORD_AUDIO',
                'android.permission.SYSTEM_ALERT_WINDOW',
            ],
            permissions: [
                'android.permission.ACCESS_FINE_LOCATION',
                'android.permission.ACCESS_COARSE_LOCATION',
                'android.permission.ACCESS_BACKGROUND_LOCATION',
                'android.permission.CAMERA',
                'android.permission.RECEIVE_BOOT_COMPLETED',
                'android.permission.VIBRATE',
                'android.permission.WAKE_LOCK',
                'android.permission.INTERNET',
                'android.permission.ACCESS_NETWORK_STATE',
                'android.permission.ACCESS_WIFI_STATE',
                'android.permission.POST_NOTIFICATIONS',
                'android.permission.FOREGROUND_SERVICE',
                'android.permission.FOREGROUND_SERVICE_LOCATION',
            ],
            intentFilters: [
                {
                    action: 'VIEW',
                    data: [
                        { scheme: 'https', host: 'www.krustyburger.com.ar' },
                        { scheme: 'https', host: 'krustyburger.com.ar' },
                    ],
                    category: ['BROWSABLE', 'DEFAULT'],
                },
            ],
            config: {
                ...config.android?.config,
                googleMaps: {
                    ...config.android?.config?.googleMaps,
                    apiKey: googleMapsApiKey || '',
                },
            },
        },
        plugins: [
            'expo-secure-store',
            'expo-router',
            './plugins/withAndroidManifest.js',
            'expo-status-bar',
            'expo-font',
            'expo-updates',
            [
                'expo-splash-screen',
                {
                    image: './assets/icon.png',
                    imageWidth: 250,
                    resizeMode: 'contain',
                    backgroundColor: '#FFFFFF',
                },
            ],
            [
                'expo-camera',
                {
                    cameraPermission: 'KrustyBurger necesita acceso a la cámara para escanear códigos QR y cupones.',
                },
            ],
            [
                'expo-image-picker',
                {
                    photosPermission: 'KrustyBurger necesita acceso a tus fotos para subir imágenes.',
                    cameraPermission: 'KrustyBurger necesita acceso a la cámara para tomar fotos.',
                },
            ],
            [
                'expo-location',
                {
                    isIosBackgroundLocationEnabled: true,
                    isAndroidBackgroundLocationEnabled: true,
                    isAndroidForegroundServiceEnabled: true,
                    locationAlwaysAndWhenInUsePermission: 'KrustyBurger necesita tu ubicación para el seguimiento de pedidos en tiempo real.',
                    locationAlwaysPermission: 'KrustyBurger necesita tu ubicación para el seguimiento de pedidos en tiempo real.',
                    locationWhenInUsePermission: 'KrustyBurger necesita tu ubicación para el seguimiento de pedidos.',
                },
            ],
            [
                'expo-notifications',
                {
                    icon: './assets/notification-icon.png',
                    color: '#F5C518',
                    sounds: [
                        './assets/sounds/krustyyotequieromucho.wav',
                        './assets/sounds/saxolisa.wav',
                        './assets/sounds/circopararapapa.wav',
                    ],
                },
            ],
            [
                'expo-build-properties',
                {
                    android: {
                        compileSdkVersion: 37,
                        targetSdkVersion: 36,
                        buildToolsVersion: '37.0.0',
                        agpVersion: '9.0.0',
                        enableMinifyInReleaseBuilds: true,
                        enableShrinkResourcesInReleaseBuilds: true,
                        extraProguardRules: `
                          # ============================================================
                          # PROGUARD RULES - Krusty Burger
                          # Necesarias para que R8 no elimine clases que se usan
                          # por reflexión en runtime (Reanimated, GestureHandler, etc.)
                          # ============================================================

                          # Expo Notifications
                          -keep class expo.modules.notifications.** { *; }

                          # Expo Modules Core (genérico, por si acaso)
                          -keep class expo.modules.** { *; }

                          # React Native Gesture Handler
                          -keep class com.swmansion.gesturehandler.** { *; }
                          -keepclassmembers class * extends com.facebook.react.bridge.JavaScriptModule { *; }
                          -keepclassmembers class * extends com.facebook.react.bridge.NativeModule { *; }
                          -keepclassmembers class * { @com.facebook.react.bridge.ReactMethod *; }

                          # React Native Reanimated
                          -keep class com.swmansion.reanimated.** { *; }

                          # React Native Worklets (dependencia de Reanimated 4)
                          -keep class com.swmansion.worklets.** { *; }

                          # React Native Core - TurboModules
                          -keep class com.facebook.react.turbomodule.** { *; }
                          -keep class com.facebook.react.bridge.** { *; }
                          -keep class com.facebook.react.uimanager.** { *; }

                          # Hermes
                          -keep class com.facebook.hermes.** { *; }
                          -keep class com.facebook.hermes.unicode.** { *; }
                          -keep class com.facebook.jni.** { *; }
                        `,
                    },
                    ios: {
                        deploymentTarget: '16.4',
                    },
                },
            ],
            [
                'expo-gradle-jvmargs',
                {
                    xmx: '4g',
                    maxMetaspace: '1g',
                },
            ],
            './plugins/withForegroundServiceLocation.js',
            'expo-web-browser',
            '@react-native-community/datetimepicker',
            'expo-sharing',
            'expo-image',
        ],
        updates: {
            enabled: true,
            checkAutomatically: 'ON_LOAD',
            fallbackToCacheTimeout: 3000,
            url: 'https://u.expo.dev/709ab55b-7649-4a00-8a9c-a9dfd6aa2277',
        },
        extra: {
            ...config.extra,
            router: {
                origin: false,
            },
            eas: {
                projectId: "709ab55b-7649-4a00-8a9c-a9dfd6aa2277"
            },
        },
        runtimeVersion: {
            policy: 'appVersion',
        },
        owner: 'agenciapowa',
    };
};