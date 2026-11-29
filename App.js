import React, { useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
import { buildVelqaraMcaddon, bytesToBase64 } from './src/bedrockPack';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  Linking,
  NativeModules,
  PanResponder,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const PURPLE = '#A855F7';
const CYAN = '#22D3EE';
const BG = '#08090D';
const CARD = '#11131B';
const MUTED = '#9297A7';
const Overlay = NativeModules.VelqaraOverlay;

const moduleGroups = [
  {
    title: 'Visuals',
    items: [
      ['Screen shake', 'Убрать тряску экрана', false],
      ['Fulbright', 'Освещение мира', false],
      ['Swing animation', 'Анимация взмаха', false],
      ['Custom fog', 'Туман и палитра', false],
      ['Custom sky', 'Цвет неба', false],
      ['Item physics', 'Физика предметов', false],
      ['Aspect ratio', '4:3 · 5:4 · 16:9 · 16:10', false],
      ['Custom FOV', 'Поле зрения', false],
      ['Glint', 'Цвет зачарований', false],
    ],
  },
  {
    title: 'Overlays',
    items: [
      ['Watermark', 'Velqara · FPS · CPS · BPS', true],
      ['Array list', 'Список включённых функций', true],
      ['Potion HUD', 'Эффекты и таймеры', false],
      ['Target HUD', 'Карточка последней цели', false],
      ['Inventory HUD', 'Сетка инвентаря', false],
      ['Armor HUD', 'Броня и прочность', false],
      ['Death position', 'Метка и координаты', false],
      ['Waypoints', 'Точки на карте', false],
    ],
  },
  {
    title: 'World tools',
    items: [
      ['Item ESP', 'Предметы на земле', false],
      ['Block ESP', 'Сундуки, бочки и блоки', false],
      ['Mob ESP', 'Подсветка мобов', false],
      ['Player ESP', 'Подсветка игроков', false],
      ['Jump circle', 'Кольцо прыжка', false],
      ['Projectile predict', 'Траектория броска', false],
      ['TNT timer', 'Таймер динамита', false],
      ['Free camera', 'Свободная камера', false],
      ['Ore vision', 'Руды через блоки', false],
    ],
  },
  {
    title: 'Audio',
    items: [
      ['Hit sounds', 'Звуки ударов', false],
      ['Kill sounds', 'Мемные звуки убийства', false],
      ['Hit particles', 'Сердца, доллары и цвета', false],
    ],
  },
];

function Pill({ children, active, onPress, accent = PURPLE }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.pill, active && styles.pillActive, active && { backgroundColor: accent + '33', borderColor: accent, shadowColor: accent }]}>
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{children}</Text>
    </TouchableOpacity>
  );
}

function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function RangeSlider({ value, onChange, min = 0, max = 100, step = 1, accent = PURPLE }) {
  const widthRef = useRef(1);
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  const responder = useMemo(() => {
    const update = (x) => {
      const width = Math.max(widthRef.current, 1);
      const ratio = Math.max(0, Math.min(1, x / width));
      const raw = min + ratio * (max - min);
      const stepped = Math.round(raw / step) * step;
      onChangeRef.current(Math.max(min, Math.min(max, Number(stepped.toFixed(2)))));
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => update(event.nativeEvent.locationX),
      onPanResponderMove: (event) => update(event.nativeEvent.locationX),
    });
  }, [min, max, step]);
  const progress = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return (
    <View style={styles.sliderTouchArea} onLayout={(event) => { widthRef.current = event.nativeEvent.layout.width; }} {...responder.panHandlers}>
      <View style={styles.sliderTrack}>
        <View style={[styles.sliderFill, { width: (progress * 100) + '%', backgroundColor: accent }]} />
        <View style={[styles.sliderThumb, { left: (progress * 100) + '%', backgroundColor: accent }]} />
      </View>
    </View>
  );
}
function AnimatedVLogo() {
  const left = useRef(new Animated.Value(0)).current;
  const right = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.82)).current;

  useEffect(() => {
    const draw = Animated.loop(Animated.sequence([
      Animated.timing(left, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(right, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.delay(700),
      Animated.parallel([
        Animated.timing(left, { toValue: 0, duration: 260, useNativeDriver: true }),
        Animated.timing(right, { toValue: 0, duration: 260, useNativeDriver: true }),
      ]),
    ]));
    const breathe = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.82, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    draw.start();
    breathe.start();
    return () => { draw.stop(); breathe.stop(); };
  }, [left, right, pulse]);

  return (
    <Animated.View style={[styles.vStage, { transform: [{ scale: pulse }] }]}>
      <Animated.View style={[styles.vStroke, styles.vStrokeLeft, { transform: [{ scaleY: left }, { rotate: '-24deg' }] }]} />
      <Animated.View style={[styles.vStroke, styles.vStrokeRight, { transform: [{ scaleY: right }, { rotate: '24deg' }] }]} />
      <View style={styles.vGlow} />
    </Animated.View>
  );
}


function NeonBackground() {
  const drift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(drift, { toValue: 1, duration: 4200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(drift, { toValue: 0, duration: 4200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [drift]);
  const shift = drift.interpolate({ inputRange: [0, 1], outputRange: [-24, 24] });
  return (
    <View pointerEvents="none" style={styles.neonBackground}>
      <Animated.View style={[styles.neonOrb, { transform: [{ translateX: shift }, { translateY: 18 }] }]} />
      <Animated.View style={[styles.neonOrbTwo, { transform: [{ translateX: shift.interpolate({ inputRange: [-24, 24], outputRange: [20, -20] }) }, { translateY: -10 }] }]} />
      <View style={styles.neonGrid} />
    </View>
  );
}


function PulseRing({ children, color = PURPLE }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.035, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return <Animated.View style={{ transform: [{ scale: pulse }], shadowColor: color, shadowOpacity: 0.95, shadowRadius: 24 }}>{children}</Animated.View>;
}

function WeatherParticles({ enabled, type, color }) {
  const drift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!enabled) return undefined;
    const loop = Animated.loop(Animated.timing(drift, { toValue: 1, duration: type === 'rain' ? 1500 : 4200, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [enabled, type, drift]);
  if (!enabled) return null;
  const particles = [4, 14, 25, 37, 49, 62, 74, 86, 95];
  return <View pointerEvents="none" style={styles.weatherLayer}>{particles.map((left, i) => <Animated.View key={i} style={[type === 'rain' ? styles.rainParticle : styles.snowParticle, { left: left + '%', backgroundColor: color, opacity: 0.35 + (i % 3) * 0.18, transform: [{ translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [-80 - i * 10, 900] }) }] }]} />)}</View>;
}

function NeonRing({ value, label, color = PURPLE }) {
  return (
    <View style={styles.metricWrap}>
      <View style={[styles.metricRingOuter, { borderColor: color, shadowColor: color }]}>
        <View style={[styles.metricRingInner, { borderColor: color }]}>
          <Text style={styles.metricValue}>{value}</Text>
          <Text style={styles.metricLabel}>{label}</Text>
        </View>
      </View>
    </View>
  );
}

function DashboardMetric({ title, value, hint, color = PURPLE }) {
  return (
    <View style={styles.dashboardMetricTile}>
      <Text style={styles.dashboardMetricTitle}>{title}</Text>
      <View style={[styles.dashboardMiniRing, { borderColor: color, shadowColor: color }]}>
        <View style={[styles.dashboardMiniRingInner, { borderColor: color }]}>
          <Text style={styles.dashboardMiniValue}>{value}</Text>
        </View>
      </View>
      <Text style={styles.dashboardMetricHint}>{hint}</Text>
    </View>
  );
}

function MiniChart({ color = PURPLE }) {
  const bars = [18, 28, 22, 38, 30, 48, 26, 42, 34, 55, 40, 62];
  return (
    <View style={styles.miniChart}>
      {bars.map((height, index) => <View key={index} style={[styles.miniBar, { height, backgroundColor: color, opacity: 0.55 + index / 30 }]} />)}
    </View>
  );
}

export default function App() {
  const [tab, setTab] = useState('home');
  const [enabled, setEnabled] = useState({ Watermark: true, 'Array list': true });
  const [search, setSearch] = useState('');
  const [profile, setProfile] = useState('Default');
  const [version, setVersion] = useState('Не определена');
  const [language, setLanguage] = useState('Русский');
  const [accent, setAccent] = useState(PURPLE);
  const [storageReady, setStorageReady] = useState(false);
  const [packStatus, setPackStatus] = useState('');
  const [overlayStatus, setOverlayStatus] = useState('Оверлей выключен');
  const [sliderValues, setSliderValues] = useState({ menuSize: 100, hudOpacity: 85, espDistance: 32, jumpDuration: 1.2 });
  const [weatherEnabled, setWeatherEnabled] = useState(false);
  const [weatherType, setWeatherType] = useState('snow');
  const [booting, setBooting] = useState(true);
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.72)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenTranslate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem('velqara.settings.v1').then((raw) => {
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.enabled) setEnabled(saved.enabled);
        if (saved.profile) setProfile(saved.profile);
        if (saved.language) setLanguage(saved.language);
        if (saved.accent) setAccent(saved.accent);
        if (saved.sliderValues) setSliderValues(saved.sliderValues);
        if (typeof saved.weatherEnabled === 'boolean') setWeatherEnabled(saved.weatherEnabled);
        if (saved.weatherType) setWeatherType(saved.weatherType);
      }
    }).catch(() => {}).finally(() => setStorageReady(true));
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    AsyncStorage.setItem('velqara.settings.v1', JSON.stringify({ enabled, profile, language, accent, sliderValues, weatherEnabled, weatherType })).catch(() => {});
  }, [enabled, profile, language, accent, sliderValues, weatherEnabled, weatherType, storageReady]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoOpacity, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.spring(logoScale, { toValue: 1, friction: 6, tension: 45, useNativeDriver: true }),
    ]).start();
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(logoScale, { toValue: 1.06, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(logoScale, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    pulse.start();
    const timer = setTimeout(() => setBooting(false), 1500);
    return () => { clearTimeout(timer); pulse.stop(); };
  }, [logoOpacity, logoScale]);

  const allItems = useMemo(
    () => moduleGroups.flatMap((group) => group.items.map(([name, subtitle, risk]) => ({ name, subtitle, risk, group: group.title }))),
    []
  );
  const filtered = allItems.filter((item) => `${item.name} ${item.subtitle}`.toLowerCase().includes(search.toLowerCase()));

  const toggle = (name) => setEnabled((old) => ({ ...old, [name]: !old[name] }));
  const changeSlider = (key, value) => setSliderValues((old) => ({ ...old, [key]: value }));
  const goTo = (nextTab) => {
    if (nextTab === tab) return;
    Animated.parallel([
      Animated.timing(screenOpacity, { toValue: 0, duration: 110, useNativeDriver: true }),
      Animated.timing(screenTranslate, { toValue: 8, duration: 110, useNativeDriver: true }),
    ]).start(() => {
      setTab(nextTab);
      Animated.parallel([
        Animated.timing(screenOpacity, { toValue: 1, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(screenTranslate, { toValue: 0, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
    });
  };

  const exportBedrockPack = async () => {
    try {
      setPackStatus('Создаю mcaddon…');
      const bytes = buildVelqaraMcaddon({ enabled, accent });
      const uri = `${FileSystem.cacheDirectory}Velqara_Client.mcaddon`;
      await FileSystem.writeAsStringAsync(uri, bytesToBase64(bytes), { encoding: FileSystem.EncodingType.Base64 });
      if (!(await Sharing.isAvailableAsync())) {
        setPackStatus('Файл создан в памяти приложения');
        Alert.alert('Пакет создан', `Файл готов: ${uri}`);
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: 'application/octet-stream', dialogTitle: 'Импортировать Velqara в Minecraft' });
      setPackStatus('Пакет готов к импорту');
    } catch (error) {
      setPackStatus('Ошибка экспорта');
      Alert.alert('Не удалось создать пакет', String(error?.message || error));
    }
  };

  const enableOverlay = async () => {
    if (!Overlay) {
      Alert.alert('Нужна новая сборка', 'Системный оверлей доступен в новой Android-сборке Velqara.');
      return;
    }
    try {
      const granted = await Overlay.requestOverlayPermission();
      if (!granted) {
        setOverlayStatus('Разрешение ожидается');
        Alert.alert('Разрешение оверлея', 'Включи «Показывать поверх других приложений» для Velqara, вернись в приложение и нажми «Включить поверх» ещё раз.');
        return;
      }
      await Overlay.startOverlay();
      setOverlayStatus('Оверлей запущен');
    } catch (_) {
      Alert.alert('Разрешение нужно включить вручную', 'Открой разрешение «Показывать поверх других приложений» для Velqara Client и повтори.');
    }
  };

  const disableOverlay = async () => {
    try { await Overlay?.stopOverlay(); } catch (_) {}
    setOverlayStatus('Оверлей выключен');
  };

  const openMinecraft = async () => {
    if (Platform.OS === 'android') {
      try {
        if (Overlay?.launchMinecraft) {
          await Overlay.launchMinecraft();
          return;
        }
        await IntentLauncher.startActivityAsync('android.intent.action.MAIN', { packageName: 'com.mojang.minecraftpe', category: 'android.intent.category.LAUNCHER' });
        return;
      } catch (_) {
        // Some vendor launchers do not resolve MAIN/LAUNCHER by package. Try the public URI next.
        try { await Linking.openURL('minecraft://'); return; } catch (_) {}
        Alert.alert('Minecraft не найден', 'Не удалось открыть com.mojang.minecraftpe. Проверь, что Minecraft установлен из любого источника.');
      }
    }
    const candidates = ['minecraft://', 'minecraftpe://'];
    for (const url of candidates) {
      try {
        if (await Linking.canOpenURL(url)) {
          await Linking.openURL(url);
          return;
        }
      } catch (_) {}
    }
    Alert.alert('Minecraft не найден', 'Открой Minecraft вручную. В APK добавим запуск по пакету com.mojang.minecraftpe.');
  };

  const detectVersion = () => {
    if (Platform.OS !== 'android') {
      setVersion('Только в Android APK');
      Alert.alert('Проверка версии', 'В веб-предпросмотре установленные Android-приложения недоступны. В APK версия читается из Android PackageManager.');
      return;
    }
    setVersion('Пакет: com.mojang.minecraftpe');
    Alert.alert('Проверка установки', 'Velqara использует пакет com.mojang.minecraftpe и не обращается к Google Play. Точную versionName Android не отдаёт этому Expo-модулю; её можно посмотреть в системных сведениях о приложении.');
  };

  const tr = (ru, en) => language === 'English' ? en : ru;
  const secondaryAccent = accent === CYAN ? PURPLE : CYAN;
  const moduleLabel = (name) => {
    const labels = {
      'Screen shake': ['Убрать тряску экрана', 'Screen shake'], 'Fulbright': ['Fulbright', 'Fulbright'], 'Swing animation': ['Анимация взмаха', 'Swing animation'],
      'Custom fog': ['Туман', 'Custom fog'], 'Custom sky': ['Небо', 'Custom sky'], 'Item physics': ['Физика предметов', 'Item physics'], 'Aspect ratio': ['Соотношение сторон', 'Aspect ratio'], 'Custom FOV': ['Поле зрения', 'Custom FOV'], 'Glint': ['Зачарование', 'Glint'],
      'Watermark': ['Водяной знак', 'Watermark'], 'Array list': ['Список функций', 'Array list'], 'Potion HUD': ['Эффекты', 'Potion HUD'], 'Target HUD': ['Цель', 'Target HUD'], 'Inventory HUD': ['Инвентарь', 'Inventory HUD'], 'Armor HUD': ['Броня', 'Armor HUD'], 'Death position': ['Место смерти', 'Death position'], 'Waypoints': ['Точки', 'Waypoints'],
      'Item ESP': ['ESP предметов', 'Item ESP'], 'Block ESP': ['ESP блоков', 'Block ESP'], 'Mob ESP': ['ESP мобов', 'Mob ESP'], 'Player ESP': ['ESP игроков', 'Player ESP'], 'Jump circle': ['Кольцо прыжка', 'Jump circle'], 'Projectile predict': ['Траектория броска', 'Projectile predict'], 'TNT timer': ['Таймер TNT', 'TNT timer'], 'Free camera': ['Свободная камера', 'Free camera'], 'Ore vision': ['Руды через блоки', 'Ore vision'],
      'Hit sounds': ['Звуки ударов', 'Hit sounds'], 'Kill sounds': ['Звуки убийства', 'Kill sounds'], 'Hit particles': ['Частицы ударов', 'Hit particles']
    };
    const pair = labels[name] || [name, name];
    return language === 'English' ? pair[1] : pair[0];
  };

  const renderHome = () => (
    <ScrollView contentContainerStyle={styles.dashboardContent}>
      <View style={styles.buildBanner}><Text style={styles.buildBannerTitle}>VELQARA 0.5.0</Text><Text style={styles.buildBannerText}>NEW APK · TEST BUILD</Text></View>
      <View style={styles.dashboardTopBar}>
        <View>
          <Text style={[styles.dashboardBrand, { color: accent, textShadowColor: accent, textShadowRadius: 10 }]}>VELQARA CLIENT</Text>
          <Text style={styles.dashboardPageTitle}>{tr('ЦЕНТР УПРАВЛЕНИЯ', 'CONTROL CENTER')}</Text><Text style={[styles.buildStamp, { color: secondaryAccent }]}>{tr('СБОРКА 0.4.0 · UI READY', 'BUILD 0.4.0 · UI READY')}</Text>
        </View>
        <View style={[styles.headerLive, { borderColor: accent, backgroundColor: accent + '18', shadowColor: accent, shadowOpacity: 0.7, shadowRadius: 12 }]}><View style={[styles.headerLiveDot, { backgroundColor: secondaryAccent, shadowColor: secondaryAccent, shadowOpacity: 0.9, shadowRadius: 7 }]} /><Text style={styles.headerLiveText}>LIVE</Text></View>
      </View>

      <Card style={styles.dashboardMainCard}>
        <View style={styles.dashboardMainGrid}>
          <View style={styles.dashboardSideColumn}>
            <DashboardMetric title="MODULES" value={Object.values(enabled).filter(Boolean).length} hint="active" color={accent} />
            <View style={styles.dashboardChartTile}><Text style={styles.dashboardTileTitle}>FPS</Text><Text style={styles.dashboardTileValue}>120</Text><MiniChart color={accent} /></View>
            <View style={styles.dashboardInfoTile}><Text style={styles.dashboardTileTitle}>{tr('ПРОФИЛЬ', 'PROFILE')}</Text><Text style={styles.dashboardTileValueSmall}>{profile}</Text><Text style={styles.dashboardTileHint}>{tr('локальный конфиг', 'local config')}</Text></View>
          </View>
          <View style={styles.dashboardCenterColumn}>
            <Text style={styles.centerCaption}>VELQARA</Text>
            <PulseRing color={accent}><View style={[styles.centerRingOuter, { borderColor: accent, shadowColor: accent }]}>
              <View style={[styles.centerRingMiddle, { borderColor: secondaryAccent, shadowColor: secondaryAccent }]}>
                <View style={styles.centerRingInner}>
                  <Text style={styles.centerTime}>10:30</Text>
                  <Text style={[styles.centerStatus, { color: accent, textShadowColor: accent, textShadowRadius: 10 }]}>ONLINE</Text>
                </View>
              </View>
            </View></PulseRing>
            <Text style={styles.centerSubtitle}>{tr('УПРАВЛЕНИЕ BEDROCK', 'BEDROCK CONTROL')}</Text>
            <View style={[styles.centerCore, { borderColor: secondaryAccent, shadowColor: secondaryAccent }]}><Text style={styles.centerCoreText}>V</Text></View>
          </View>
          <View style={styles.dashboardSideColumn}>
            <DashboardMetric title="HUD" value={Math.round(sliderValues.hudOpacity)} hint="brightness" color={accent} />
            <View style={styles.dashboardChartTile}><Text style={styles.dashboardTileTitle}>ESP RANGE</Text><Text style={styles.dashboardTileValue}>{Math.round(sliderValues.espDistance)}m</Text><MiniChart color={secondaryAccent} /></View>
            <View style={styles.dashboardInfoTile}><Text style={styles.dashboardTileTitle}>{tr('СТАТУС', 'STATUS')}</Text><Text style={styles.dashboardTileValueSmall}>READY</Text><Text style={styles.dashboardTileHint}>{version === 'Не определена' ? 'Bedrock detected' : version}</Text></View>
          </View>
        </View>
      </Card>

      <Card style={[styles.wideChartCard, { borderColor: accent, shadowColor: accent }]}><View style={styles.rowBetween}><Text style={styles.dashboardTileTitle}>{tr('ПРОИЗВОДИТЕЛЬНОСТЬ', 'PERFORMANCE')}</Text><Text style={[styles.dashboardAccentValue, { color: accent, textShadowColor: accent, textShadowRadius: 8 }]}>STABLE</Text></View><MiniChart color={accent} /><View style={styles.chartLegend}><Text style={styles.dashboardTileHint}>FPS 120</Text><Text style={styles.dashboardTileHint}>CPS 8</Text><Text style={styles.dashboardTileHint}>BPS 4.2</Text></View></Card>

      <View style={styles.dashboardActionGrid}>
        {[['modules','✦','Модули'],['hud','◈','HUD'],['profiles','▱','Профили'],['packs','◆','Packs'],['settings','⚙','Настройки'],['overlay','◉','Оверлей']].map(([id, icon, label]) => (
          <TouchableOpacity key={id} style={styles.dashboardAction} onPress={() => id === 'overlay' ? enableOverlay() : goTo(id)}><Text style={[styles.dashboardActionIcon, { color: accent, textShadowColor: secondaryAccent }]}>{icon}</Text><Text style={styles.dashboardActionText}>{tr(label, ({'Модули':'Modules','Профили':'Profiles','Настройки':'Settings','Оверлей':'Overlay'})[label] || label)}</Text></TouchableOpacity>
        ))}
      </View>

      <Card style={[styles.dashboardMinecraftCard, { borderColor: accent, shadowColor: accent, shadowOpacity: 0.38, shadowRadius: 18 }]}>
        <View style={styles.rowBetween}><View><Text style={styles.dashboardTileTitle}>MINECRAFT BEDROCK</Text><Text style={styles.dashboardTileHint}>com.mojang.minecraftpe</Text></View><View style={styles.dot} /></View>
        <TouchableOpacity style={[styles.dashboardPrimaryButton, { backgroundColor: accent, borderColor: '#FFFFFF', shadowColor: accent }]} onPress={openMinecraft}><Text style={styles.primaryText}>{tr('Запустить Minecraft', 'Launch Minecraft')}</Text></TouchableOpacity>
        <View style={styles.dashboardButtonRow}><TouchableOpacity style={styles.dashboardSecondaryButton} onPress={exportBedrockPack}><Text style={styles.outlineText}>{tr('Экспорт .mcaddon', 'Export .mcaddon')}</Text></TouchableOpacity><TouchableOpacity style={styles.dashboardSecondaryButton} onPress={detectVersion}><Text style={styles.outlineText}>{tr('Проверить', 'Check')}</Text></TouchableOpacity></View>
      </Card>

      <Card style={[styles.warning, { borderColor: accent, shadowColor: accent, shadowOpacity: 0.25, shadowRadius: 14 }]}><Text style={[styles.warningTitle, { color: accent }]}>{tr('BAN RISK', 'BAN RISK')}</Text><Text style={styles.muted}>{tr('ESP, руды и свободная камера могут нарушать правила серверов.', 'ESP, ore vision and free camera may violate server rules.')}</Text></Card>
    </ScrollView>
  );

  const renderModules = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>{tr('Модули', 'Modules')}</Text>
      <TextInput value={search} onChangeText={setSearch} placeholder={tr('Поиск модулей', 'Search modules')} placeholderTextColor={MUTED} style={styles.input} />
      {moduleGroups.map((group) => {
        const items = filtered.filter((item) => item.group === group.title);
        if (!items.length) return null;
        return <View key={group.title}><Text style={styles.sectionTitle}>{tr(group.title === 'World tools' ? 'Инструменты мира' : group.title === 'Overlays' ? 'Оверлеи' : group.title === 'Audio' ? 'Звук' : 'Визуал', group.title)}</Text><Card>{items.map((item) => <View key={item.name} style={styles.moduleItem}><View style={{ flex: 1 }}><View style={styles.row}><Text style={styles.moduleName}>{moduleLabel(item.name)}</Text>{(['Item ESP', 'Block ESP', 'Mob ESP', 'Player ESP', 'Ore vision', 'Free camera'].includes(item.name)) && <Text style={styles.risk}>BAN RISK</Text>}</View><Text style={styles.muted}>{language === 'English' ? item.name : item.subtitle}</Text></View><Switch value={!!enabled[item.name]} onValueChange={() => toggle(item.name)} trackColor={{ false: '#2A2D38', true: accent }} thumbColor="#FFFFFF" /></View>)}</Card></View>;
      })}
    </ScrollView>
  );

  const renderHud = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>{tr('HUD и экран', 'HUD & screen')}</Text>
      <Card>
        <Text style={styles.cardTitle}>Предпросмотр HUD</Text>
        <Animated.View style={[styles.hudPreview, { borderColor: accent, shadowColor: accent, opacity: Math.max(0.22, sliderValues.hudOpacity / 100), transform: [{ scale: sliderValues.menuSize / 100 }] }]}>
          <Text style={[styles.hudWatermark, { color: accent }]}>VELQARA</Text>
          <Text style={[styles.hudStats, { fontSize: 9 + sliderValues.menuSize / 55 }]}>FPS 120   CPS 8   BPS 4.2   ESP {Math.round(sliderValues.espDistance)}m</Text>
          <Text style={styles.hudArray}>Watermark{enabled['Array list'] ? '\nArray list' : ''}</Text>
          <View style={styles.hotbar}><View/><View/><View/><View/><View/><View/><View/><View/><View/></View>
        </Animated.View>
      </Card>
      <Card><View style={styles.rowBetween}><Text style={styles.cardTitle}>Размер меню</Text><Text style={[styles.value, { color: accent }]}>{Math.round(sliderValues.menuSize)}%</Text></View><RangeSlider value={sliderValues.menuSize} min={75} max={125} onChange={(v) => changeSlider('menuSize', v)} accent={accent} /></Card>
      <Card><View style={styles.rowBetween}><Text style={styles.cardTitle}>Прозрачность HUD</Text><Text style={[styles.value, { color: accent }]}>{Math.round(sliderValues.hudOpacity)}%</Text></View><RangeSlider value={sliderValues.hudOpacity} min={0} max={100} onChange={(v) => changeSlider('hudOpacity', v)} accent={accent} /></Card>
      <Card><View style={styles.rowBetween}><Text style={styles.cardTitle}>Дальность ESP</Text><Text style={[styles.value, { color: accent }]}>{Math.round(sliderValues.espDistance)} блоков</Text></View><RangeSlider value={sliderValues.espDistance} min={8} max={128} onChange={(v) => changeSlider('espDistance', v)} accent={accent} /></Card>
      <Card><View style={styles.rowBetween}><Text style={styles.cardTitle}>Длительность jump circle</Text><Text style={[styles.value, { color: accent }]}>{sliderValues.jumpDuration.toFixed(1)} сек</Text></View><RangeSlider value={sliderValues.jumpDuration} min={0.3} max={3} step={0.1} onChange={(v) => changeSlider('jumpDuration', v)} accent={accent} /></Card>
    </ScrollView>
  );

  const renderProfiles = () => (
    <ScrollView contentContainerStyle={styles.content}><Text style={styles.pageTitle}>{tr('Профили', 'Profiles')}</Text><Card><Text style={styles.cardTitle}>Активный профиль</Text><TextInput value={profile} onChangeText={setProfile} style={styles.input} placeholder="Название профиля" placeholderTextColor={MUTED} /><View style={styles.row}><TouchableOpacity style={styles.primarySmall} onPress={() => Alert.alert('Сохранено', `Профиль «${profile}» сохранён локально.`)}><Text style={styles.primaryText}>Сохранить</Text></TouchableOpacity><TouchableOpacity style={styles.outlineSmall} onPress={() => setEnabled({ Watermark: true, 'Array list': true })}><Text style={styles.outlineText}>Сбросить</Text></TouchableOpacity></View></Card><Card><Text style={styles.cardTitle}>Локальное хранение</Text><Text style={styles.muted}>Настройки остаются на устройстве. Облачный вход не требуется.</Text></Card></ScrollView>
  );

  const renderPacks = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>{tr('Bedrock-пакеты', 'Bedrock packs')}</Text>
      <Card style={styles.packCard}><Text style={styles.cardTitle}>Velqara Behavior Pack</Text><Text style={styles.muted}>Скриптовые функции локального мира: Fulbright, particles, sounds, TNT HUD, jump circle, death position и waypoints.</Text><View style={styles.rowBetween}><Pill active>Готов к экспорту</Pill><Text style={styles.value}>1.26.60+</Text></View></Card>
      <Card style={styles.packCard}><Text style={styles.cardTitle}>Velqara Resource Pack</Text><Text style={styles.muted}>Fog и визуальные ресурсы. Пакет импортируется вместе с behavior pack.</Text><View style={styles.rowBetween}><Pill active>Готов к экспорту</Pill><Text style={styles.value}>Resource</Text></View></Card>
      <TouchableOpacity style={styles.primaryButton} onPress={exportBedrockPack}><Text style={styles.primaryText}>Установить пакеты в Minecraft</Text></TouchableOpacity>
      <Card><Text style={styles.cardTitle}>После импорта</Text><Text style={styles.muted}>Выбери Minecraft в системном окне, затем открой настройки мира и активируй Velqara Behavior и Resource packs.</Text></Card>
    </ScrollView>
  );

  const renderSettings = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>{tr('Настройки', 'Settings')}</Text>
      <Card><Text style={styles.cardTitle}>{tr('Язык', 'Language')}</Text><View style={styles.moduleRow}><Pill active={language === 'Русский'} onPress={() => setLanguage('Русский')} accent={accent}>Русский</Pill><Pill active={language === 'English'} onPress={() => setLanguage('English')} accent={accent}>English</Pill></View><Text style={styles.muted}>{tr('Текст интерфейса переключается сразу.', 'The interface switches immediately.')}</Text></Card>
      <Card><Text style={styles.cardTitle}>{tr('Акцентный цвет', 'Accent color')}</Text><View style={styles.moduleRow}>{[[PURPLE, 'Фиолетовый', 'Purple'], [CYAN, 'Циан', 'Cyan'], ['#FACC15', 'Жёлтый', 'Yellow'], ['#34D399', 'Зелёный', 'Green']].map(([color, ru, en]) => <TouchableOpacity key={color} onPress={() => setAccent(color)} style={[styles.colorChoice, { backgroundColor: color, borderColor: accent === color ? '#FFFFFF' : 'transparent', shadowColor: color, shadowOpacity: accent === color ? 0.9 : 0, shadowRadius: 12 }]}><Text style={styles.colorLabel}>{tr(ru, en)}</Text></TouchableOpacity>)}</View><Text style={styles.muted}>{tr('Цвет применяется к кругам, кнопкам, навигации, слайдерам и свечению.', 'Applied to rings, buttons, navigation, sliders and glow.')}</Text></Card>
      <Card><View style={styles.rowBetween}><Text style={styles.cardTitle}>{tr('Снег и дождь', 'Snow and rain')}</Text><Switch value={weatherEnabled} onValueChange={setWeatherEnabled} trackColor={{ false: '#2A2D38', true: accent }} thumbColor="#FFFFFF" /></View><View style={styles.moduleRow}><Pill active={weatherType === 'snow'} onPress={() => { setWeatherType('snow'); setWeatherEnabled(true); }} accent={accent}>❄ {tr('Снег', 'Snow')}</Pill><Pill active={weatherType === 'rain'} onPress={() => { setWeatherType('rain'); setWeatherEnabled(true); }} accent={accent}>╱ {tr('Дождь', 'Rain')}</Pill></View><Text style={styles.muted}>{weatherEnabled ? tr('Эффект включён поверх интерфейса.', 'Effect is active over the interface.') : tr('Эффект выключен.', 'Effect is off.')}</Text></Card>
      <Card><View style={styles.rowBetween}><Text style={styles.cardTitle}>{tr('Bedrock-пакет', 'Bedrock pack')}</Text><TouchableOpacity style={[styles.primarySmall, { backgroundColor: accent, borderColor: '#FFFFFF', shadowColor: accent }]} onPress={exportBedrockPack}><Text style={styles.primaryText}>{tr('Экспорт', 'Export')}</Text></TouchableOpacity></View><Text style={styles.muted}>{tr('После экспорта выбери Minecraft в системном меню.', 'Choose Minecraft in the system share menu after export.')}</Text></Card>
      <Card><Text style={styles.cardTitle}>{tr('Совместимость', 'Compatibility')}</Text><Text style={styles.muted}>{tr('Bedrock 1.26.60+ · сборка 0.4.0', 'Bedrock 1.26.60+ · build 0.4.0')}</Text></Card>
    </ScrollView>
  );

  if (booting) return <SafeAreaView style={styles.splash}><StatusBar barStyle="light-content" backgroundColor={BG} /><Animated.View style={[styles.splashLogoWrap, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}><AnimatedVLogo /><Text style={styles.splashTitle}>VELQARA CLIENT</Text><Text style={styles.splashSubtitle}>BEDROCK CLIENT</Text><ActivityIndicator color={CYAN} size="small" style={styles.splashSpinner} /></Animated.View></SafeAreaView>;
  return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" backgroundColor={BG} /><View style={styles.app}><NeonBackground /><WeatherParticles enabled={weatherEnabled} type={weatherType} color={accent} /><Animated.View style={[styles.screen, { opacity: screenOpacity, transform: [{ translateY: screenTranslate }] }]}>{tab === 'home' && renderHome()}{tab === 'modules' && renderModules()}{tab === 'hud' && renderHud()}{tab === 'profiles' && renderProfiles()}{tab === 'packs' && renderPacks()}{tab === 'settings' && renderSettings()}</Animated.View><View style={styles.nav}>{[['home', tr('Главная', 'Home'), '⌂'], ['modules', tr('Модули', 'Modules'), '✦'], ['hud', 'HUD', '◈'], ['profiles', tr('Профили', 'Profiles'), '▱'], ['packs', 'Packs', '◆'], ['settings', tr('Настройки', 'Settings'), '⚙']].map(([id, label, icon]) => <TouchableOpacity key={id} onPress={() => goTo(id)} style={styles.navItem}><Text style={[styles.navIcon, tab === id && { color: accent }]}>{icon}</Text><Text style={[styles.navLabel, tab === id && { color: accent }]}>{label}</Text></TouchableOpacity>)}</View></View></SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG }, app: { flex: 1, backgroundColor: '#050711' }, dashboardContent: { padding: 12, paddingBottom: 108 }, dashboardTopBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }, buildBanner: { backgroundColor: '#FF2BD6', borderColor: '#22D3EE', borderWidth: 2, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 12, shadowColor: '#FF2BD6', shadowOpacity: 0.95, shadowRadius: 18, elevation: 12 }, buildBannerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900', letterSpacing: 2 }, buildBannerText: { color: '#08090D', fontSize: 9, fontWeight: '900', letterSpacing: 2, marginTop: 2 }, dashboardBrand: { color: CYAN, fontSize: 10, fontWeight: '900', letterSpacing: 3 }, dashboardPageTitle: { color: '#FFFFFF', fontSize: 21, fontWeight: '900', letterSpacing: 1, marginTop: 5 }, headerLive: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#6D3DCC', borderRadius: 22, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#140D2F' }, headerLiveDot: { width: 7, height: 7, borderRadius: 7, backgroundColor: '#34D399', marginRight: 6 }, headerLiveText: { color: '#E0D5FF', fontSize: 9, fontWeight: '900', letterSpacing: 1 }, dashboardMainCard: { backgroundColor: '#040510', borderColor: PURPLE, borderRadius: 28, padding: 10, shadowColor: PURPLE, shadowOpacity: 0.72, shadowRadius: 30, elevation: 12 }, dashboardMainGrid: { flexDirection: 'row', alignItems: 'stretch', minHeight: 430 }, dashboardSideColumn: { flex: 0.92, justifyContent: 'space-between', paddingVertical: 4 }, dashboardCenterColumn: { flex: 1.2, alignItems: 'center', justifyContent: 'center' }, dashboardMetricTile: { alignItems: 'center', backgroundColor: '#0B0E24', borderWidth: 1, borderColor: '#27215A', borderRadius: 18, paddingVertical: 10, marginBottom: 8 }, dashboardMetricTitle: { color: '#C6B8F4', fontSize: 8, fontWeight: '900', letterSpacing: 1, marginBottom: 7 }, dashboardMiniRing: { width: 78, height: 78, borderRadius: 42, borderWidth: 3, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.7, shadowRadius: 14, elevation: 7 }, dashboardMiniRingInner: { width: 62, height: 62, borderRadius: 34, borderWidth: 1, backgroundColor: '#080B1B', alignItems: 'center', justifyContent: 'center' }, dashboardMiniValue: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' }, dashboardMetricHint: { color: '#747BA6', fontSize: 8, marginTop: 5 }, dashboardChartTile: { backgroundColor: '#0B0E24', borderWidth: 1, borderColor: '#27215A', borderRadius: 18, padding: 10, marginBottom: 8 }, dashboardInfoTile: { backgroundColor: '#0B0E24', borderWidth: 1, borderColor: '#27215A', borderRadius: 18, padding: 10, minHeight: 72, justifyContent: 'center' }, dashboardTileTitle: { color: '#CDBBFF', fontSize: 9, fontWeight: '900', letterSpacing: 1 }, dashboardTileValue: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', marginTop: 4 }, dashboardTileValueSmall: { color: '#FFFFFF', fontSize: 13, fontWeight: '900', marginTop: 5 }, dashboardTileHint: { color: '#777FA4', fontSize: 8, marginTop: 4 }, dashboardAccentValue: { color: CYAN, fontSize: 9, fontWeight: '900' }, miniChart: { height: 66, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 10, marginTop: 2 }, miniBar: { width: 5, borderRadius: 4, shadowColor: PURPLE, shadowOpacity: 0.75, shadowRadius: 5 }, centerCaption: { color: '#CDBBFF', fontSize: 10, fontWeight: '900', letterSpacing: 2, marginBottom: 12 }, centerRingOuter: { width: 176, height: 176, borderRadius: 100, borderWidth: 3, borderColor: PURPLE, alignItems: 'center', justifyContent: 'center', shadowColor: PURPLE, shadowOpacity: 0.95, shadowRadius: 28, elevation: 18 }, centerRingMiddle: { width: 158, height: 158, borderRadius: 90, borderWidth: 3, borderColor: CYAN, alignItems: 'center', justifyContent: 'center', shadowColor: CYAN, shadowOpacity: 0.8, shadowRadius: 20 }, centerRingInner: { width: 136, height: 136, borderRadius: 80, backgroundColor: '#080B1B', borderWidth: 1, borderColor: '#342468', alignItems: 'center', justifyContent: 'center' }, centerTime: { color: '#FFFFFF', fontSize: 29, fontWeight: '300', letterSpacing: 1 }, centerStatus: { color: '#FF5DEA', fontSize: 9, fontWeight: '900', letterSpacing: 2, marginTop: 5 }, centerSubtitle: { color: '#7C86B4', fontSize: 8, fontWeight: '900', letterSpacing: 1, marginTop: 14 }, centerCore: { width: 36, height: 36, borderRadius: 20, borderWidth: 2, borderColor: CYAN, alignItems: 'center', justifyContent: 'center', marginTop: 12, shadowColor: CYAN, shadowOpacity: 0.8, shadowRadius: 12 }, centerCoreText: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' }, wideChartCard: { backgroundColor: '#080B1B', borderColor: '#33236B', borderRadius: 22, padding: 14, marginTop: 12, shadowColor: PURPLE, shadowOpacity: 0.25, shadowRadius: 16, elevation: 7 }, chartLegend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }, dashboardActionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 12 }, dashboardAction: { width: '31.5%', height: 84, backgroundColor: '#0A0D20', borderRadius: 18, borderWidth: 1, borderColor: '#2E2761', alignItems: 'center', justifyContent: 'center', marginBottom: 9, shadowColor: PURPLE, shadowOpacity: 0.15, shadowRadius: 8, elevation: 3 }, dashboardActionIcon: { color: CYAN, fontSize: 22, textShadowColor: PURPLE, textShadowRadius: 10 }, dashboardActionText: { color: '#E6E4FF', fontSize: 9, fontWeight: '900', marginTop: 7 }, dashboardMinecraftCard: { backgroundColor: '#090D1C', borderColor: '#1B5D72', borderRadius: 22, padding: 14, marginTop: 3 }, dashboardPrimaryButton: { backgroundColor: PURPLE, borderColor: '#D49CFF', borderWidth: 1, borderRadius: 24, height: 46, alignItems: 'center', justifyContent: 'center', marginTop: 14, shadowColor: PURPLE, shadowOpacity: 0.55, shadowRadius: 14, elevation: 7 }, dashboardButtonRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 }, dashboardSecondaryButton: { width: '48%', height: 42, borderRadius: 20, borderWidth: 1, borderColor: '#3A4165', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0E1326' },
dashboardCard: { backgroundColor: '#0A1024', borderColor: '#3C2B78', borderRadius: 28, padding: 14, shadowColor: PURPLE, shadowOpacity: 0.28, shadowRadius: 18, elevation: 8 }, dashboardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }, dashboardEyebrow: { color: CYAN, fontSize: 9, fontWeight: '900', letterSpacing: 2 }, dashboardTitle: { color: '#FFF', fontSize: 15, fontWeight: '900', letterSpacing: 1, marginTop: 3 }, livePill: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#6C44C8', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#17113A' }, liveDot: { width: 7, height: 7, borderRadius: 7, backgroundColor: '#34D399', marginRight: 6, shadowColor: '#34D399', shadowOpacity: 0.9, shadowRadius: 6 }, liveText: { color: '#D8C7FF', fontSize: 9, fontWeight: '900', letterSpacing: 1 }, dashboardMetrics: { flexDirection: 'row', justifyContent: 'space-between' }, metricCard: { flex: 1, alignItems: 'center', paddingVertical: 4 }, metricCaption: { color: '#B8B9D6', fontSize: 10, fontWeight: '800', marginBottom: 7 }, metricWrap: { width: 78, height: 78, alignItems: 'center', justifyContent: 'center' }, metricRingOuter: { width: 74, height: 74, borderRadius: 40, borderWidth: 3, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.75, shadowRadius: 14, elevation: 7 }, metricRingInner: { width: 58, height: 58, borderRadius: 32, borderWidth: 1, backgroundColor: '#090D1D', alignItems: 'center', justifyContent: 'center' }, metricValue: { color: '#FFF', fontSize: 19, fontWeight: '900' }, metricLabel: { color: '#A7B0C8', fontSize: 8, fontWeight: '800', marginTop: 1 }, metricHint: { color: '#7F86A8', fontSize: 9, marginTop: 6 }, weatherLayer: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 4, overflow: 'hidden' }, snowParticle: { position: 'absolute', top: -20, width: 7, height: 7, borderRadius: 8, shadowOpacity: 0.9, shadowRadius: 10 }, rainParticle: { position: 'absolute', top: -30, width: 2, height: 22, borderRadius: 2, shadowOpacity: 0.9, shadowRadius: 8, transform: [{ rotate: '18deg' }] }, neonBackground: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }, neonOrb: { position: 'absolute', width: 280, height: 280, borderRadius: 160, top: -90, left: -95, backgroundColor: PURPLE, opacity: 0.30, shadowColor: PURPLE, shadowOpacity: 0.9, shadowRadius: 70, elevation: 20 }, neonOrbTwo: { position: 'absolute', width: 240, height: 240, borderRadius: 140, right: -70, bottom: 70, backgroundColor: CYAN, opacity: 0.22, shadowColor: CYAN, shadowOpacity: 0.9, shadowRadius: 70, elevation: 20 }, neonGrid: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderWidth: 1, borderColor: '#172A4D', opacity: 0.45 }, screen: { flex: 1 }, content: { padding: 16, paddingBottom: 108 }, splash: { flex: 1, backgroundColor: BG, alignItems: 'center', justifyContent: 'center' }, splashLogoWrap: { alignItems: 'center' }, logoLarge: { width: 116, height: 116, borderRadius: 36, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', shadowColor: PURPLE, shadowOpacity: 0.85, shadowRadius: 28, shadowOffset: { width: 0, height: 0 }, elevation: 18 }, vStage: { width: 140, height: 140, alignItems: 'center', justifyContent: 'center', position: 'relative' }, vStroke: { position: 'absolute', bottom: 24, width: 12, height: 94, borderRadius: 10, backgroundColor: '#FFFFFF', shadowColor: CYAN, shadowOpacity: 0.95, shadowRadius: 20, elevation: 18 }, vStrokeLeft: { left: 48 }, vStrokeRight: { left: 80 }, vGlow: { position: 'absolute', width: 100, height: 100, borderRadius: 60, borderWidth: 2, borderColor: CYAN, opacity: 0.22, shadowColor: PURPLE, shadowOpacity: 0.9, shadowRadius: 30 }, logoLargeImage: { width: 132, height: 132, borderRadius: 40, shadowColor: CYAN, shadowOpacity: 0.75, shadowRadius: 26, shadowOffset: { width: 0, height: 0 }, elevation: 18 }, logoLargeText: { color: '#FFF', fontSize: 68, fontWeight: '900' }, splashTitle: { color: '#FFF', fontSize: 25, fontWeight: '900', letterSpacing: 5, marginTop: 22 }, splashSubtitle: { color: CYAN, fontSize: 11, fontWeight: '800', letterSpacing: 3, marginTop: 7 }, splashSpinner: { marginTop: 24 },
  hero: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }, eyebrow: { color: CYAN, fontSize: 10, fontWeight: '800', letterSpacing: 2 }, title: { color: '#FFF', fontSize: 24, fontWeight: '900', marginTop: 6 }, subtitle: { color: '#A7B0C8', fontSize: 12, marginTop: 8, maxWidth: 270, lineHeight: 20 }, logo: { width: 58, height: 58, borderRadius: 20, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', shadowColor: PURPLE, shadowOpacity: 0.7, shadowRadius: 20, shadowOffset: { width: 0, height: 0 } }, logoImage: { width: 62, height: 62, borderRadius: 20, shadowColor: CYAN, shadowOpacity: 0.9, shadowRadius: 18, elevation: 12 }, logoText: { color: '#FFF', fontSize: 32, fontWeight: '900' }, card: { backgroundColor: '#0D1220', borderWidth: 1, borderColor: '#26375B', borderRadius: 26, padding: 16, marginBottom: 14 }, statusCard: { borderColor: '#283542' }, packCard: { borderColor: '#3B2360', backgroundColor: '#12101C' }, packIcon: { color: CYAN, fontSize: 24 }, packStatus: { color: '#34D399', fontSize: 12, fontWeight: '800', marginTop: 10 }, overlayCard: { borderColor: '#174A55', backgroundColor: '#0C171C' }, overlayIcon: { color: CYAN, fontSize: 24 }, row: { flexDirection: 'row', alignItems: 'center', gap: 8 }, rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, cardTitle: { color: '#F4F7FF', fontSize: 14, fontWeight: '800' }, muted: { color: '#929FBB', fontSize: 12, lineHeight: 19, marginTop: 5 }, dot: { width: 10, height: 10, borderRadius: 8, backgroundColor: '#34D399' }, primaryButton: { backgroundColor: '#7C3AED', borderColor: '#C084FC', borderWidth: 1, borderRadius: 26, height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 18 }, primarySmall: { backgroundColor: '#7C3AED', borderColor: '#C084FC', borderWidth: 1, borderRadius: 22, paddingVertical: 12, paddingHorizontal: 18, marginTop: 14 }, primaryText: { color: '#FFF', fontSize: 13, fontWeight: '900' }, outlineButton: { height: 44, alignItems: 'center', justifyContent: 'center', marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: '#3A3D4A' }, outlineText: { color: '#E7E8EF', fontSize: 13, fontWeight: '800' }, outlineSmall: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 18, marginTop: 14, marginLeft: 10, borderWidth: 1, borderColor: '#3A3D4A' }, sectionTitle: { color: '#E8ECFF', fontSize: 11, fontWeight: '900', letterSpacing: 1, textTransform: 'uppercase', marginTop: 10, marginBottom: 10 }, bigNumber: { color: '#FFF', fontSize: 30, fontWeight: '900' }, moduleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }, pill: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 99, backgroundColor: '#1B1E29', borderWidth: 1, borderColor: '#2A2D38' }, pillActive: { backgroundColor: '#24104A', borderColor: '#C084FC', shadowColor: PURPLE, shadowOpacity: 0.45, shadowRadius: 8, elevation: 5 }, pillText: { color: MUTED, fontSize: 12, fontWeight: '700' }, pillTextActive: { color: '#F2E8FF' }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 }, quick: { width: '47%', minHeight: 86, backgroundColor: '#0D1220', borderColor: '#384B7A', borderRadius: 24, borderWidth: 1, padding: 14, justifyContent: 'space-between' }, quickIcon: { color: CYAN, fontSize: 21, textShadowColor: PURPLE, textShadowRadius: 10 }, quickLabel: { color: '#FFF', fontWeight: '800' }, warning: { borderColor: '#654B12', backgroundColor: '#17140C' }, warningTitle: { color: '#FACC15', fontWeight: '900', fontSize: 13, letterSpacing: 1 }, pageTitle: { color: '#FFF', fontSize: 22, fontWeight: '900', marginBottom: 16 }, input: { backgroundColor: '#10182A', borderRadius: 22, borderWidth: 1, borderColor: '#2B2E3B', color: '#FFF', paddingHorizontal: 14, height: 48, marginTop: 12 }, moduleItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#202330' }, moduleName: { color: '#FFF', fontSize: 15, fontWeight: '800' }, risk: { color: '#FACC15', fontSize: 9, fontWeight: '900', borderWidth: 1, borderColor: '#6B5312', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4 }, value: { color: '#67E8F9', fontSize: 12, fontWeight: '900' }, slider: { height: 8, borderRadius: 8, backgroundColor: '#292D39', marginTop: 16, overflow: 'hidden' }, sliderTouchArea: { height: 34, justifyContent: 'center', marginTop: 10 }, sliderTrack: { height: 8, borderRadius: 8, backgroundColor: '#292D39', position: 'relative' }, sliderThumb: { position: 'absolute', width: 20, height: 20, borderRadius: 12, top: -6, marginLeft: -10, borderWidth: 3, borderColor: '#FFF', shadowColor: '#FFF', shadowOpacity: 0.4, shadowRadius: 6, elevation: 5 }, sliderFill: { height: 8, borderRadius: 8 }, hudPreview: { height: 220, backgroundColor: '#080B18', borderRadius: 22, borderWidth: 1, borderColor: CYAN, shadowColor: CYAN, shadowOpacity: 0.28, shadowRadius: 18, elevation: 8, marginTop: 16, padding: 12, position: 'relative' }, hudWatermark: { color: PURPLE, fontWeight: '900' }, hudStats: { color: '#FFF', fontSize: 11, marginTop: 7 }, hudArray: { color: '#FFF', fontSize: 12, position: 'absolute', right: 12, top: 12, textAlign: 'right' }, hotbar: { position: 'absolute', bottom: 18, left: 35, right: 35, flexDirection: 'row', gap: 4 }, hotbarItem: { flex: 1, height: 24, backgroundColor: '#262A35', borderWidth: 1, borderColor: '#454A5B' }, colorChoice: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10, borderWidth: 2 }, colorLabel: { color: '#FFF', fontSize: 11, fontWeight: '800' }, nav: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 78, backgroundColor: '#101219', borderTopWidth: 1, borderTopColor: '#252936', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }, navItem: { alignItems: 'center', justifyContent: 'center', minWidth: 55 }, navIcon: { color: MUTED, fontSize: 22 }, navLabel: { color: MUTED, fontSize: 9, marginTop: 4, fontWeight: '700' },
});
