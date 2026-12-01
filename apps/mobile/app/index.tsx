import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ChevronRight,
  Clock3, FlaskConical, HeartPulse, Home, PawPrint, Search,
  ShieldCheck, Stethoscope, UserRound, Video, WalletCards,
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {
  COLORS, providers, tests, initialAppointments,
  Appointment, CareType, api, ApiUser, ApiError, configureApiBaseUrl,
} from '@indihealth/shared';

type Tab = 'Home' | 'Explore' | 'Bookings' | 'Profile';
type Pet = { id: string; name: string; type: string; age: string };
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const TOKEN_KEY = 'indihealth360.auth.token';

type SessionStorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

const getWebSessionStorage = (): SessionStorageLike => {
  const storage = (globalThis as typeof globalThis & { sessionStorage?: SessionStorageLike }).sessionStorage;
  if (!storage) throw new Error('Browser session storage is unavailable. Enable browser storage and try again.');
  return storage;
};

const readAuthToken = async (): Promise<string | null> => {
  if (Platform.OS === 'web') return getWebSessionStorage().getItem(TOKEN_KEY);
  if (!(await SecureStore.isAvailableAsync())) throw new Error('Secure session storage is unavailable on this device.');
  return SecureStore.getItemAsync(TOKEN_KEY);
};

const writeAuthToken = async (token: string): Promise<void> => {
  if (Platform.OS === 'web') {
    getWebSessionStorage().setItem(TOKEN_KEY, token);
    return;
  }
  if (!(await SecureStore.isAvailableAsync())) throw new Error('Secure session storage is unavailable on this device.');
  await SecureStore.setItemAsync(TOKEN_KEY, token);
};

const clearAuthToken = async (): Promise<void> => {
  if (Platform.OS === 'web') {
    getWebSessionStorage().removeItem(TOKEN_KEY);
    return;
  }
  if (await SecureStore.isAvailableAsync()) await SecureStore.deleteItemAsync(TOKEN_KEY);
};
const STORAGE = {
  appointments: 'ih-demo-appointments-v2',
  pets: 'ih-demo-pets-v2',
  profile: 'ih-demo-profile-v1',
  preferences: 'ih-demo-preferences-v1',
};

export default function App() {
  const [tab, setTab] = useState<Tab>('Home');
  const [authUser, setAuthUser] = useState<ApiUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [category, setCategory] = useState<CareType>('human');
  const [query, setQuery] = useState('');
  const [providerId, setProviderId] = useState<string | null>(null);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);
  const [testId, setTestId] = useState<string | null>(null);
  const [slot, setSlot] = useState('10:00 AM');
  const [date, setDate] = useState('19 Nov 2026');
  const [mode, setMode] = useState<'Video' | 'Clinic'>('Video');
  const [collection, setCollection] = useState<'Home collection' | 'Visit lab'>('Home collection');
  const [collectionAddress, setCollectionAddress] = useState('');
  const [collectionCentre, setCollectionCentre] = useState('IndiLabs Central Collection Centre');
  const [collectionTime, setCollectionTime] = useState('08:00 AM');
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [pets, setPets] = useState<Pet[]>([]);
  const [petName, setPetName] = useState('');
  const [petType, setPetType] = useState('Dog');
  const [hydrated, setHydrated] = useState(false);
  const [profileName, setProfileName] = useState('Jiya Seekary');
  const [profileEmail, setProfileEmail] = useState('jiya.seekary@example.com');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [privacyConsent, setPrivacyConsent] = useState(true);
  const [profileSection, setProfileSection] = useState<'main'|'notifications'|'privacy'|'support'|'activity'>('main');
  const [supportMessage, setSupportMessage] = useState('');

  useEffect(() => {
    const apiUrl = process.env.EXPO_PUBLIC_API_URL;
    if (apiUrl) configureApiBaseUrl(apiUrl);
    (async () => {
      try {
        const savedToken = await readAuthToken();
        if (savedToken) {
          try {
            const result = await api.me(savedToken);
            setAuthToken(savedToken); setAuthUser(result.user);
            setProfileName(result.user.name); setProfileEmail(result.user.email);
          } catch { await clearAuthToken(); }
        }
      } catch { setAuthError('Secure session storage is unavailable on this device.'); }
      finally { setAuthReady(true); }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [savedAppointments, savedPets, savedPreferences] = await Promise.all([
          AsyncStorage.getItem(STORAGE.appointments),
          AsyncStorage.getItem(STORAGE.pets),
          AsyncStorage.getItem(STORAGE.preferences),
        ]);
        if (savedAppointments) setAppointments(JSON.parse(savedAppointments));
        if (savedPets) setPets(JSON.parse(savedPets));
        if (savedPreferences) { const prefs = JSON.parse(savedPreferences); setNotificationsEnabled(prefs.notificationsEnabled ?? true); setPrivacyConsent(prefs.privacyConsent ?? true); }
      } catch {
        Alert.alert('Demo storage', 'Saved demo data could not be loaded. You can continue with sample data.');
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!authToken) return;
    let active = true;
    (async () => {
      try {
        const result = await api.patientProfile(authToken);
        if (!active) return;
        setProfileName(result.profile.name);
        setProfileEmail(result.profile.email);
        setProfilePhone(result.profile.phone || '');
        setAuthUser(result.profile);
        setProfileError('');
      } catch (error) {
        if (active) setProfileError(error instanceof ApiError ? error.message : 'Unable to load your patient profile.');
      }
    })();
    return () => { active = false; };
  }, [authToken]);

  const submitAuth = async () => {
    setAuthError('');
    if (!authEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authEmail.trim())) { setAuthError('Enter a valid email address.'); return; }
    if (authPassword.length < (authMode === 'register' ? 10 : 1)) { setAuthError(authMode === 'register' ? 'Password must contain at least 10 characters.' : 'Enter your password.'); return; }
    if (authMode === 'register' && authName.trim().length < 2) { setAuthError('Enter your full name.'); return; }
    if (authMode === 'register' && authPhone.trim() && authPhone.trim().length < 7) { setAuthError('Enter a valid phone number or leave it blank.'); return; }
    setAuthBusy(true);
    try {
      const result = authMode === 'register'
        ? await api.register({ name: authName.trim(), email: authEmail.trim().toLowerCase(), password: authPassword, ...(authPhone.trim() ? { phone: authPhone.trim() } : {}) })
        : await api.login({ email: authEmail.trim().toLowerCase(), password: authPassword });
      await writeAuthToken(result.token);
      setAuthToken(result.token); setAuthUser(result.user);
      setProfileName(result.user.name); setProfileEmail(result.user.email); setAuthPassword('');
    } catch (error) { setAuthError(error instanceof ApiError ? error.message : 'Unable to authenticate. Please try again.'); }
    finally { setAuthBusy(false); }
  };
  const logout = async () => {
    try {
      await clearAuthToken();
      setAuthToken(null);
      setAuthUser(null);
      setAuthPassword('');
      setAuthMode('login');
      setAuthError('');
      setProfileSection('main');
      setEditingProfile(false);
      setProviderId(null);
      setTestId(null);
      setTab('Home');
    } catch {
      setAuthError('Unable to sign out: secure session storage could not be cleared. Please try again.');
    }
  };

  const selectedProvider = providers.find((p) => p.id === providerId);
  const selectedTest = tests.find((t) => t.id === testId);
  const filteredProviders = useMemo(() => providers.filter((p) =>
    p.category === category && `${p.name} ${p.specialty}`.toLowerCase().includes(query.toLowerCase()),
  ), [category, query]);
  const filteredTests = useMemo(() => tests.filter((t) =>
    `${t.name} ${t.category} ${t.description}`.toLowerCase().includes(query.toLowerCase()),
  ), [query]);

  const persistAppointments = async (next: Appointment[]) => {
    setAppointments(next);
    await AsyncStorage.setItem(STORAGE.appointments, JSON.stringify(next));
  };
  const persistPets = async (next: Pet[]) => {
    setPets(next);
    await AsyncStorage.setItem(STORAGE.pets, JSON.stringify(next));
  };
  const saveProfile = async () => {
    if (!authToken) { setProfileError('Sign in to update your patient profile.'); return; }
    if (!profileName.trim() || !profileEmail.trim() || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(profileEmail.trim())) {
      Alert.alert('Check your details', 'Enter your name and a valid email address.'); return;
    }
    if (profilePhone.trim() && profilePhone.trim().length < 7) {
      Alert.alert('Check your phone number', 'Enter at least 7 characters or leave the phone field blank.'); return;
    }
    setProfileBusy(true); setProfileError('');
    try {
      const result = await api.updatePatientProfile(authToken, {
        name: profileName.trim(),
        email: profileEmail.trim().toLowerCase(),
        phone: profilePhone.trim() || null,
      });
      setProfileName(result.profile.name);
      setProfileEmail(result.profile.email);
      setProfilePhone(result.profile.phone || '');
      setAuthUser(result.profile);
      setEditingProfile(false);
      Alert.alert('Profile updated', 'Your patient profile has been saved to your IndiHealth account.');
    } catch (error) {
      setProfileError(error instanceof ApiError ? error.message : 'Unable to save your profile. Please try again.');
    } finally { setProfileBusy(false); }
  };
  const savePreferences = async (notifications: boolean, consent: boolean) => {
    setNotificationsEnabled(notifications); setPrivacyConsent(consent);
    await AsyncStorage.setItem(STORAGE.preferences, JSON.stringify({ notificationsEnabled: notifications, privacyConsent: consent }));
  };
  const addAppointment = async (appointment: Appointment) => {
    await persistAppointments([appointment, ...appointments]);
    setProviderId(null);
    setTestId(null);
    setSelectedPetId(null);
    setTab('Bookings');
    Alert.alert('Demo booking confirmed', `${appointment.provider}\n${appointment.date} · ${appointment.time}\nDemo only — no real payment or appointment was made.`);
  };
  const bookProvider = async () => {
    if (!selectedProvider) return;
    if (!date.trim() || !slot.trim()) { Alert.alert('Complete booking details', 'Choose an appointment date and time slot.'); return; }
    if (selectedProvider.category === 'veterinary' && !selectedPetId) { Alert.alert('Select a pet', 'Choose which pet this veterinary appointment is for, or add a pet profile first.'); setTab('Profile'); return; }
    await addAppointment({
      id: `IH-${Math.floor(3000 + Math.random() * 6000)}`,
      patient: selectedProvider.category === 'veterinary' ? `${profileName} · ${pets.find(p => p.id === selectedPetId)?.name || 'Pet'}` : profileName, provider: selectedProvider.name,
      specialty: selectedProvider.specialty, date, time: slot, mode,
      status: 'Confirmed', amount: selectedProvider.fee,
    });
  };
  const bookTest = async () => {
    if (!selectedTest) return;
    if (!date.trim()) { Alert.alert('Choose a date', 'Select a collection date before continuing.'); return; }
    if (collection === 'Home collection' && collectionAddress.trim().length < 8) { Alert.alert('Collection address required', 'Enter a complete demo address for home collection.'); return; }
    await addAppointment({
      id: `IH-${Math.floor(3000 + Math.random() * 6000)}`,
      patient: profileName, provider: 'IndiLabs Diagnostics',
      specialty: selectedTest.name, date, time: collectionTime,
      mode: collection === 'Home collection' ? 'Home collection' : 'Lab visit', status: 'Confirmed', amount: selectedTest.price,
    });
  };
  const addPet = async () => {
    if (!petName.trim()) {
      Alert.alert('Pet name required', 'Enter a name to create a demo pet profile.');
      return;
    }
    await persistPets([...pets, { id: `PET-${Date.now()}`, name: petName.trim(), type: petType, age: 'Not specified' }]);
    setPetName('');
    Alert.alert('Pet profile added', 'Your demo pet profile is ready.');
  };

  const goExplore = (next: CareType) => {
    setCategory(next); setQuery(''); setTab('Explore');
  };
  const backTo = (next: Tab = 'Explore') => {
    setProviderId(null); setTestId(null); setTab(next);
  };

  const Header = ({ title, subtitle }: { title: string; subtitle?: string }) => (
    <View style={s.header}>
      <View style={{ flex: 1 }}>
        <Text style={s.eyebrow}>INDIBIOTEK LIFESCIENCES</Text>
        <Text style={s.h1}>{title}</Text>
        {!!subtitle && <Text style={s.muted}>{subtitle}</Text>}
      </View>
      <Pressable style={s.avatar} onPress={() => setTab('Profile')}>
        <Text style={s.avatarText}>JS</Text>
      </Pressable>
    </View>
  );

  const SearchBox = ({ placeholder }: { placeholder: string }) => (
    <View style={s.searchBox}>
      <Search size={18} color={COLORS.muted} />
      <TextInput value={query} onChangeText={setQuery} placeholder={placeholder}
        placeholderTextColor={COLORS.muted} style={s.searchInput} returnKeyType="search" />
      {!!query && <Pressable onPress={() => setQuery('')}><Text style={s.clear}>Clear</Text></Pressable>}
    </View>
  );

  const SectionTitle = ({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) => (
    <View style={s.sectionRow}>
      <Text style={s.sectionTitle}>{title}</Text>
      {!!action && <Pressable onPress={onAction}><Text style={s.link}>{action}</Text></Pressable>}
    </View>
  );

  const ProviderCard = ({ item }: { item: typeof providers[number] }) => (
    <Pressable style={s.providerCard} onPress={() => setProviderId(item.id)}>
      <View style={s.providerAvatar}><Text style={s.providerInitials}>{item.initials}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={s.cardTitle}>{item.name}</Text>
        <Text style={s.muted}>{item.specialty} · {item.experience}</Text>
        <Text style={s.rating}>★ {item.rating} <Text style={s.muted}>({item.reviews} reviews)</Text></Text>
        <Text style={s.caption}>{item.location}</Text>
      </View>
      <View style={s.cardTrailing}>
        <Text style={s.price}>{money(item.fee)}</Text>
        <ChevronRight color={COLORS.primary} size={19} />
      </View>
    </Pressable>
  );

  const CategoryCard = ({ title, subtitle, tint, icon, onPress }: {
    title: string; subtitle: string; tint: string; icon: React.ReactNode; onPress: () => void;
  }) => (
    <Pressable onPress={onPress} style={[s.categoryCard, { backgroundColor: tint }]}>
      <View style={s.categoryIcon}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={s.categoryTitle}>{title}</Text>
        <Text style={s.categorySubtitle}>{subtitle}</Text>
      </View>
      <ArrowRight size={17} color={COLORS.secondary} />
    </Pressable>
  );

  const HomeScreen = () => (
    <>
      <Header title="IndiHealth 360" subtitle="Healthcare, connected." />
      <View style={s.welcomeCard}>
        <View style={{ flex: 1 }}>
          <Text style={s.welcomeTitle}>Hello, Jiya 👋</Text>
          <Text style={s.welcomeSubtitle}>Your health journey, all in one place.</Text>
          <Text style={s.welcomeHint}>How can we help you today?</Text>
        </View>
        <View style={s.welcomeIcon}><HeartPulse color={COLORS.primary} size={27} /></View>
      </View>
      <SearchBox placeholder="Search doctors, tests or services" />
      <View style={s.welcomeCard}>
        <View style={{flex:1}}>
          <Text style={s.welcomeTitle}>Your care, one place</Text>
          <Text style={s.welcomeSubtitle}>Browse trusted care options for people and pets.</Text>
        </View>
        <View style={s.welcomeIcon}><ShieldCheck color={COLORS.primary} size={25}/></View>
      </View>
      <SectionTitle title="Quick actions"/>
      <View style={s.quickActions}>
        <Pressable style={s.quickAction} onPress={()=>goExplore('human')}><HeartPulse color={COLORS.primary}/><Text style={s.quickActionText}>Find a doctor</Text></Pressable>
        <Pressable style={s.quickAction} onPress={()=>goExplore('veterinary')}><PawPrint color={COLORS.primary}/><Text style={s.quickActionText}>Vet for my pet</Text></Pressable>
        <Pressable style={s.quickAction} onPress={()=>goExplore('diagnostics')}><FlaskConical color={COLORS.primary}/><Text style={s.quickActionText}>Book a test</Text></Pressable>
      </View>
      <SectionTitle title="Your care at a glance"/>
      <View style={s.insightCard}>
        <View style={s.insightRow}><View style={s.insightIcon}><CalendarDays color={COLORS.primary} size={17}/></View><View style={{flex:1}}><Text style={s.cardTitle}>Appointments</Text><Text style={s.caption}>View and manage your demo bookings</Text></View><Text style={s.insightValue}>{appointments.length}</Text></View>
        <View style={s.insightDivider}/>
        <View style={s.insightRow}><View style={s.insightIcon}><PawPrint color={COLORS.primary} size={17}/></View><View style={{flex:1}}><Text style={s.cardTitle}>Pet profiles</Text><Text style={s.caption}>Keep your pets' details together</Text></View><Text style={s.insightValue}>{pets.length}</Text></View>
        <View style={s.insightDivider}/>
        <View style={s.insightRow}><View style={s.insightIcon}><FlaskConical color={COLORS.primary} size={17}/></View><View style={{flex:1}}><Text style={s.cardTitle}>Diagnostic services</Text><Text style={s.caption}>Explore available sample tests</Text></View><Text style={s.insightValue}>{tests.length}</Text></View>
      </View>

      <SectionTitle title="Explore healthcare" />
      <View style={s.categoryList}>
        <CategoryCard title="Human healthcare" subtitle="Doctors & specialists" tint="#DDF3EC" icon={<HeartPulse color={COLORS.primary} size={22} />} onPress={() => goExplore('human')} />
        <CategoryCard title="Veterinary care" subtitle="Care for your pets" tint="#EAF2FA" icon={<PawPrint color="#28627A" size={22} />} onPress={() => goExplore('veterinary')} />
        <CategoryCard title="Diagnostics" subtitle="Tests, labs & reports" tint="#FFF2DF" icon={<FlaskConical color="#B87921" size={22} />} onPress={() => goExplore('diagnostics')} />
      </View>
      <View style={s.quickStats}>
        <Pressable style={s.quickStat} onPress={() => setTab('Bookings')}>
          <CalendarDays color={COLORS.primary} size={20} /><Text style={s.quickNumber}>{appointments.length}</Text><Text style={s.quickLabel}>My bookings</Text>
        </Pressable>
        <View style={s.statDivider} />
        <Pressable style={s.quickStat} onPress={() => setTab('Profile')}>
          <PawPrint color={COLORS.primary} size={20} /><Text style={s.quickNumber}>{pets.length}</Text><Text style={s.quickLabel}>Pet profiles</Text>
        </Pressable>
        <View style={s.statDivider} />
        <Pressable style={s.quickStat} onPress={() => goExplore('diagnostics')}>
          <FlaskConical color={COLORS.primary} size={20} /><Text style={s.quickNumber}>{tests.length}</Text><Text style={s.quickLabel}>Tests available</Text>
        </Pressable>
      </View>
      <SectionTitle title="Recommended doctors" action="See all" onAction={() => goExplore('human')} />
      {providers.filter((p) => p.category === 'human').slice(0, 2).map((p) => <ProviderCard key={p.id} item={p} />)}
      <View style={s.trustBanner}>
        <ShieldCheck color={COLORS.primary} size={23} />
        <View style={{ flex: 1 }}><Text style={s.cardTitle}>Care that stays connected</Text><Text style={s.muted}>Appointments, pet profiles and diagnostic bookings in one place.</Text></View>
      </View>
      <Text style={s.demoNotice}>DEMO PROTOTYPE · All providers, prices and bookings are fictional sample data.</Text>
    </>
  );

  const ExploreScreen = () => (
    <>
      <Header title="Explore services" subtitle="Find the right care for you and your family." />
      <View style={s.segmentRow}>
        {([
          ['human', 'Human'], ['veterinary', 'Veterinary'], ['diagnostics', 'Diagnostics'],
        ] as [CareType, string][]).map(([key, label]) => (
          <Pressable key={key} onPress={() => { setCategory(key); setQuery(''); }} style={[s.segment, category === key && s.segmentActive]}>
            <Text style={[s.segmentText, category === key && s.segmentTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <SearchBox placeholder={category === 'diagnostics' ? 'Search tests or categories' : 'Search doctors or specialties'} />
      {category === 'diagnostics' ? (
        <>
          <View style={s.infoStrip}><FlaskConical size={18} color="#A66A18" /><Text style={s.infoText}>Book a test with a partner laboratory. Sample collection is simulated.</Text></View>
          {filteredTests.map((test) => (
            <Pressable key={test.id} style={s.testCard} onPress={() => setTestId(test.id)}>
              <View style={s.testIcon}><FlaskConical color={COLORS.primary} size={21} /></View>
              <View style={{ flex: 1 }}><Text style={s.cardTitle}>{test.name}</Text><Text style={s.muted}>{test.description}</Text><Text style={s.caption}>Report: {test.turnaround} · {test.category}</Text></View>
              <View style={s.cardTrailing}><Text style={s.price}>{money(test.price)}</Text><Text style={s.link}>Book</Text></View>
            </Pressable>
          ))}
          {!filteredTests.length && <Text style={s.empty}>No diagnostic tests match your search.</Text>}
        </>
      ) : (
        <>
          <View style={s.resultsMeta}><Text style={s.muted}>{filteredProviders.length} providers found</Text><Text style={s.caption}>Sample listings</Text></View>
          {filteredProviders.map((p) => <ProviderCard key={p.id} item={p} />)}
          {!filteredProviders.length && <Text style={s.empty}>No providers match your search.</Text>}
        </>
      )}
    </>
  );

  const BookingsScreen = () => (
    <>
      <Header title="My bookings" subtitle="Your appointments and diagnostic orders." />
      <View style={s.bookingSummary}><Text style={s.bookingSummaryNumber}>{appointments.length}</Text><View style={{ flex: 1 }}><Text style={s.cardTitle}>Demo bookings</Text><Text style={s.muted}>Saved locally on this device · tap a booking to manage it</Text></View><CalendarDays color={COLORS.primary} size={25} /></View>
      {appointments.map((a) => (
        <View key={a.id} style={s.bookingCard}>
          <View style={s.bookingTop}><Text style={s.bookingId}>{a.id}</Text><Text style={[s.status, a.status === 'Confirmed' ? s.statusOk : a.status === 'Pending' ? s.statusPending : s.statusDone]}>{a.status}</Text></View>
          <Text style={s.cardTitle}>{a.provider}</Text><Text style={s.muted}>{a.specialty}</Text>
          <Pressable style={{marginTop:8,alignSelf:'flex-start'}} onPress={() => setExpandedBookingId(expandedBookingId === a.id ? null : a.id)}><Text style={s.link}>{expandedBookingId === a.id ? 'Hide details' : 'View booking details'}</Text></Pressable>
          {expandedBookingId === a.id && <View style={s.bookingDetail}><Text style={s.caption}>BOOKING REFERENCE</Text><Text style={s.cardTitle}>{a.id}</Text><Text style={s.caption}>PATIENT</Text><Text style={s.muted}>{a.patient}</Text><Text style={s.caption}>PROVIDER / LAB</Text><Text style={s.muted}>{a.provider}</Text><Text style={s.caption}>SERVICE</Text><Text style={s.muted}>{a.specialty}</Text><Text style={s.caption}>DATE & TIME</Text><Text style={s.muted}>{a.date} · {a.time}</Text><Text style={s.caption}>BOOKING MODE</Text><Text style={s.muted}>{a.mode}</Text><Text style={s.caption}>DEMO AMOUNT</Text><Text style={s.cardTitle}>{money(a.amount)}</Text></View>}
          <View style={s.bookingMeta}><CalendarDays size={15} color={COLORS.primary} /><Text style={s.muted}>{a.date} · {a.time}</Text></View>
          <View style={s.bookingMeta}><Clock3 size={15} color={COLORS.primary} /><Text style={s.muted}>{a.mode}</Text><Text style={[s.price, { marginLeft: 'auto' }]}>{money(a.amount)}</Text></View>
          {a.status !== 'Cancelled' && a.status !== 'Completed' && <View style={s.bookingActions}>
            <Pressable style={s.secondaryButton} onPress={() => Alert.alert('Reschedule booking', 'Choose a new demo date.', [
              { text: 'Cancel', style: 'cancel' },
              { text: '20 Nov 2026', onPress: async () => { await persistAppointments(appointments.map(x => x.id === a.id ? { ...x, date: '20 Nov 2026', time: '11:00 AM' } : x)); Alert.alert('Updated', 'Demo booking rescheduled to 20 Nov 2026 at 11:00 AM.'); } },
              { text: '21 Nov 2026', onPress: async () => { await persistAppointments(appointments.map(x => x.id === a.id ? { ...x, date: '21 Nov 2026', time: '02:00 PM' } : x)); Alert.alert('Updated', 'Demo booking rescheduled to 21 Nov 2026 at 02:00 PM.'); } },
            ])}><Text style={s.secondaryButtonText}>Reschedule</Text></Pressable>
            <Pressable style={s.cancelButton} onPress={() => Alert.alert('Cancel booking?', 'This only updates the local demo record.', [
              { text: 'Keep booking', style: 'cancel' },
              { text: 'Cancel booking', style: 'destructive', onPress: async () => { await persistAppointments(appointments.map(x => x.id === a.id ? { ...x, status: 'Cancelled' } : x)); } },
            ])}><Text style={s.cancelButtonText}>Cancel</Text></Pressable>
          </View>}
        </View>
      ))}
      {!appointments.length && <View style={s.emptyCard}><CalendarDays size={30} color={COLORS.muted} /><Text style={s.cardTitle}>No bookings yet</Text><Text style={s.muted}>Your appointments and diagnostic orders will appear here.</Text><Pressable onPress={() => setTab('Explore')} style={s.primaryButton}><Text style={s.primaryButtonText}>Explore services</Text></Pressable></View>}
      <Text style={s.demoNotice}>No real appointment has been created and no payment has been collected.</Text>
    </>
  );

  const ProfileScreen = () => (
    <>
      <Header title={profileSection === 'main' ? 'Your profile' : profileSection === 'notifications' ? 'Notifications' : profileSection === 'privacy' ? 'Privacy & consent' : 'Help & support'} subtitle={profileSection === 'main' ? 'Manage your account and pet profiles.' : 'Manage your demo account preferences.'} />
      {profileSection !== 'main' && <Pressable style={s.backButton} onPress={() => setProfileSection('main')}><ArrowLeft color={COLORS.primary} size={18}/><Text style={s.link}>Back to profile</Text></Pressable>}
      {profileSection === 'main' && <View style={s.profileCard}><View style={[s.avatar, { width: 58, height: 58, borderRadius: 20 }]}><Text style={s.avatarText}>{profileName.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase()}</Text></View><View style={{ flex: 1 }}><Text style={s.cardTitle}>{profileName}</Text><Text style={s.muted}>{profileEmail}</Text><Text style={s.caption}>Verified account profile · Synced with IndiHealth</Text></View><Pressable onPress={() => { setProfileError(''); setEditingProfile(v => !v); }}><Text style={s.link}>{editingProfile ? 'Close' : 'Edit'}</Text></Pressable></View>}
      {profileSection === 'main' && !!profileError && <Text style={s.muted}>{profileError}</Text>}
      {profileSection === 'main' && editingProfile && <View style={s.formCard}><Text style={s.cardTitle}>Personal information</Text><TextInput value={profileName} onChangeText={setProfileName} placeholder="Full name" autoCapitalize="words" style={s.input}/><TextInput value={profileEmail} onChangeText={setProfileEmail} placeholder="Email address" keyboardType="email-address" autoCapitalize="none" style={s.input}/><TextInput value={profilePhone} onChangeText={setProfilePhone} placeholder="Phone number (optional)" keyboardType="phone-pad" style={s.input}/><Pressable style={[s.primaryButton, profileBusy && { opacity: 0.6 }]} onPress={saveProfile} disabled={profileBusy}><Text style={s.primaryButtonText}>{profileBusy ? 'Saving…' : 'Save profile'}</Text></Pressable><Text style={s.caption}>Changes are saved securely to your account database.</Text></View>}
      {profileSection === 'notifications' && <View style={s.formCard}><Text style={s.cardTitle}>Appointment notifications</Text><Text style={s.muted}>Control demo reminders shown in this app. No push notifications are sent.</Text><Pressable style={s.settingRow} onPress={() => savePreferences(!notificationsEnabled, privacyConsent)}><Text style={s.cardTitle}>Reminders {notificationsEnabled ? 'On' : 'Off'}</Text><Text style={s.link}>{notificationsEnabled ? 'Turn off' : 'Turn on'}</Text></Pressable><Text style={s.caption}>You have {appointments.filter(a => a.status === 'Confirmed' || a.status === 'Pending').length} active demo bookings.</Text></View>}
      {profileSection === 'privacy' && <View style={s.formCard}><Text style={s.cardTitle}>Demo data & consent</Text><Text style={s.muted}>This prototype stores fictional profile and booking data locally on this device. Do not enter real medical information.</Text><Pressable style={s.settingRow} onPress={() => savePreferences(notificationsEnabled, !privacyConsent)}><Text style={s.cardTitle}>Local demo data consent</Text><Text style={s.link}>{privacyConsent ? 'Enabled' : 'Disabled'}</Text></Pressable><Text style={s.caption}>Consent preference is saved locally. This is not a legal consent workflow.</Text></View>}
      {profileSection === 'activity' && <View style={s.formCard}><Text style={s.cardTitle}>Recent activity</Text><Text style={s.muted}>Updates generated from your local demo bookings.</Text>{appointments.length === 0 ? <Text style={s.caption}>No updates yet.</Text> : appointments.slice(0,8).map(a => <View key={a.id} style={s.settingRow}><View style={{flex:1}}><Text style={s.cardTitle}>{a.status === 'Cancelled' ? 'Booking cancelled' : 'Booking '+a.status.toLowerCase()}</Text><Text style={s.caption}>{a.provider} · {a.date} · {a.id}</Text></View><Text style={s.caption}>{a.status}</Text></View>)}</View>}
      {profileSection === 'support' && <View style={s.formCard}><Text style={s.cardTitle}>Contact demo support</Text><Text style={s.muted}>Describe the issue. This creates a local confirmation only; no message is sent to a support team.</Text><TextInput value={supportMessage} onChangeText={setSupportMessage} placeholder="How can we help?" multiline style={[s.input, {minHeight:100, textAlignVertical:'top'}]}/><Pressable style={s.primaryButton} onPress={() => { if (!supportMessage.trim()) { Alert.alert('Message required', 'Please describe your issue.'); return; } Alert.alert('Request recorded', 'Your demo support request has been recorded on screen. No message was transmitted.'); setSupportMessage(''); }}><Text style={s.primaryButtonText}>Submit support request</Text></Pressable></View>}
      {profileSection === 'main' && <><SectionTitle title="Pet profiles" />
      {profileSection === 'main' && pets.map((pet) => <View key={pet.id} style={s.petCard}><View style={s.petIcon}><PawPrint color={COLORS.primary} size={21} /></View><View style={{ flex: 1 }}><Text style={s.cardTitle}>{pet.name}</Text><Text style={s.muted}>{pet.type} · {pet.age}</Text></View><Pressable onPress={() => Alert.alert('Remove pet profile?', 'This removes the local demo pet profile.', [{text:'Keep',style:'cancel'},{text:'Remove',style:'destructive',onPress:()=>persistPets(pets.filter(p=>p.id!==pet.id))}])}><Text style={s.cancelButtonText}>Remove</Text></Pressable></View>)}
      <View style={s.formCard}>
        <Text style={s.cardTitle}>Add a pet</Text><Text style={s.muted}>Create a demo profile to explore veterinary services.</Text>
        <TextInput value={petName} onChangeText={setPetName} placeholder="Pet name" placeholderTextColor={COLORS.muted} style={s.input} />
        <View style={s.petTypeRow}>{['Dog', 'Cat', 'Other'].map((type) => <Pressable key={type} onPress={() => setPetType(type)} style={[s.petType, petType === type && s.petTypeActive]}><Text style={[s.petTypeText, petType === type && s.petTypeTextActive]}>{type}</Text></Pressable>)}</View>
        <Pressable style={s.primaryButton} onPress={addPet}><Text style={s.primaryButtonText}>Add pet profile</Text></Pressable>
      </View></>}
      {profileSection === 'main' && <><SectionTitle title="Account & support" />
      {[['Personal information', () => setEditingProfile(true)], ['Notifications & updates', () => setProfileSection('activity')], ['Notification preferences', () => setProfileSection('notifications')], ['Privacy & consent', () => setProfileSection('privacy')], ['Help and support', () => setProfileSection('support')]].map(([label, action]) => <Pressable key={label as string} style={s.settingRow} onPress={action as () => void}><Text style={s.cardTitle}>{label as string}</Text><ChevronRight color={COLORS.muted} size={18} /></Pressable>)}</>}
      {profileSection === 'main' && <Pressable accessibilityRole="button" accessibilityLabel="Sign out of IndiHealth 360" style={[s.settingRow, { marginTop: 12, borderColor: '#F1D8D8', backgroundColor: '#FFF7F7' }]} onPress={logout}><Text style={[s.cardTitle, { color: COLORS.danger }]}>Sign out</Text><Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: '800' }}>Log out</Text></Pressable>}
      {profileSection === 'main' && <Text style={s.demoNotice}>Do not enter real medical information in this prototype.</Text>}
    </>
  );

  const ProviderDetail = () => selectedProvider ? (
    <>
      <Pressable style={s.backButton} onPress={() => backTo()}><ArrowLeft color={COLORS.primary} size={18} /><Text style={s.link}>Back to results</Text></Pressable>
      <View style={s.detailHero}><View style={[s.providerAvatar, { width: 76, height: 76, borderRadius: 25 }]}><Text style={[s.providerInitials, { fontSize: 23 }]}>{selectedProvider.initials}</Text></View><Text style={s.detailName}>{selectedProvider.name}</Text><Text style={s.muted}>{selectedProvider.specialty} · {selectedProvider.experience}</Text><Text style={s.rating}>★ {selectedProvider.rating} · {selectedProvider.reviews} reviews</Text><Text style={s.caption}>{selectedProvider.location}</Text></View>
      {selectedProvider.category === 'veterinary' && <><SectionTitle title="Who is this visit for?" />{pets.length ? <View style={s.petTypeRow}>{pets.map(pet => <Pressable key={pet.id} onPress={() => setSelectedPetId(pet.id)} style={[s.petType, selectedPetId === pet.id && s.petTypeActive]}><Text style={[s.petTypeText, selectedPetId === pet.id && s.petTypeTextActive]}>{pet.name} · {pet.type}</Text></Pressable>)}</View> : <View style={s.infoStrip}><PawPrint size={18} color={COLORS.primary}/><Text style={s.infoText}>Add a pet profile before booking veterinary care.</Text></View>}</>}
      <SectionTitle title="Choose appointment date" />
      <View style={s.choiceRow}>{['18 Nov 2026', '19 Nov 2026', '20 Nov 2026'].map((d) => <Pressable key={d} onPress={() => setDate(d)} style={[s.choice, date === d && s.choiceActive]}><Text style={[s.choiceText, date === d && s.choiceTextActive]}>{d}</Text></Pressable>)}</View>
      <SectionTitle title="Available time slots" />
      <View style={s.slotGrid}>{['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'].map((t) => <Pressable key={t} onPress={() => setSlot(t)} style={[s.slot, slot === t && s.slotActive]}><Text style={[s.slotText, slot === t && s.slotTextActive]}>{t}</Text></Pressable>)}</View>
      <SectionTitle title="Consultation mode" />
      <View style={s.modeRow}><Pressable onPress={() => setMode('Video')} style={[s.modeCard, mode === 'Video' && s.modeActive]}><Video color={mode === 'Video' ? COLORS.primary : COLORS.muted} size={20} /><Text style={s.cardTitle}>Video</Text><Text style={s.caption}>Online consultation</Text></Pressable><Pressable onPress={() => setMode('Clinic')} style={[s.modeCard, mode === 'Clinic' && s.modeActive]}><Stethoscope color={mode === 'Clinic' ? COLORS.primary : COLORS.muted} size={20} /><Text style={s.cardTitle}>Visit clinic</Text><Text style={s.caption}>In-person visit</Text></Pressable></View>
      <View style={s.totalRow}><View><Text style={s.cardTitle}>Consultation fee</Text><Text style={s.caption}>Demo pricing</Text></View><Text style={s.totalPrice}>{money(selectedProvider.fee)}</Text></View>
      <Pressable style={s.primaryButton} onPress={bookProvider}><Text style={s.primaryButtonText}>Confirm demo booking · {money(selectedProvider.fee)}</Text></Pressable>
      <Text style={s.demoNotice}>No payment is processed. Provider availability is illustrative.</Text>
    </>
  ) : null;

  const TestDetail = () => selectedTest ? (
    <>
      <Pressable style={s.backButton} onPress={() => backTo()}><ArrowLeft color={COLORS.primary} size={18} /><Text style={s.link}>Back to tests</Text></Pressable>
      <View style={s.detailHero}><View style={[s.testIcon, { width: 66, height: 66 }]}><FlaskConical color={COLORS.primary} size={30} /></View><Text style={s.detailName}>{selectedTest.name}</Text><Text style={s.muted}>{selectedTest.description}</Text><Text style={s.totalPrice}>{money(selectedTest.price)}</Text><Text style={s.caption}>Indicative demo price · {selectedTest.turnaround} report</Text></View>
      <View style={s.infoStrip}><ShieldCheck size={18} color={COLORS.primary}/><Text style={s.infoText}>Preparation requirements can vary by test and by laboratory. Confirm fasting, medication and collection instructions directly with the testing laboratory or your clinician before the appointment.</Text></View>
      <SectionTitle title="Before your test" />
      <View style={s.prepCard}><Text style={s.cardTitle}>Important preparation note</Text><Text style={s.muted}>This catalogue does not provide personalised medical preparation advice. Check the test-specific instructions supplied by the laboratory. Do not stop prescribed medication unless your clinician tells you to.</Text><Text style={s.caption}>Indicative turnaround: {selectedTest.turnaround} · Catalogue category: {selectedTest.category}</Text></View>
      <SectionTitle title="Collection preference" />
      <View style={s.modeRow}><Pressable onPress={() => setCollection('Home collection')} style={[s.modeCard, collection === 'Home collection' && s.modeActive]}><Home color={COLORS.primary} size={20} /><Text style={s.cardTitle}>Home collection</Text><Text style={s.caption}>Sample collected at home</Text></Pressable><Pressable onPress={() => setCollection('Visit lab')} style={[s.modeCard, collection === 'Visit lab' && s.modeActive]}><FlaskConical color={COLORS.primary} size={20} /><Text style={s.cardTitle}>Visit lab</Text><Text style={s.caption}>Visit a collection centre</Text></Pressable></View>
      {collection === 'Home collection' ? <View style={s.formCard}><Text style={s.cardTitle}>Collection address</Text><Text style={s.muted}>Enter a fictional address for this demo booking. No collector will be dispatched.</Text><TextInput value={collectionAddress} onChangeText={setCollectionAddress} placeholder="House / street / area / city" style={s.input}/></View> : <View style={s.formCard}><Text style={s.cardTitle}>Choose collection centre</Text>{['IndiLabs Central Collection Centre','IndiLabs North Collection Centre','IndiLabs Community Lab'].map(name=><Pressable key={name} style={s.settingRow} onPress={()=>setCollectionCentre(name)}><Text style={s.cardTitle}>{name}</Text><Text style={s.link}>{collectionCentre===name?'Selected':'Select'}</Text></Pressable>)}</View>}
      <SectionTitle title="Collection date" />
      <View style={s.choiceRow}>{['19 Nov 2026', '20 Nov 2026', '21 Nov 2026'].map((d) => <Pressable key={d} onPress={() => setDate(d)} style={[s.choice, date === d && s.choiceActive]}><Text style={[s.choiceText, date === d && s.choiceTextActive]}>{d}</Text></Pressable>)}</View>
      <SectionTitle title="Preferred collection time" />
      <View style={s.choiceRow}>{['08:00 AM','09:00 AM','10:00 AM','11:00 AM'].map(t=><Pressable key={t} onPress={()=>setCollectionTime(t)} style={[s.choice,collectionTime===t&&s.choiceActive]}><Text style={[s.choiceText,collectionTime===t&&s.choiceTextActive]}>{t}</Text></Pressable>)}</View>
            <Pressable style={s.primaryButton} onPress={bookTest}><Text style={s.primaryButtonText}>Book diagnostic test · {money(selectedTest.price)}</Text></Pressable>
      <Text style={s.demoNotice}>Demo only. No sample collection or diagnostic service is scheduled.</Text>
    </>
  ) : null;

  const activeDetail = !!providerId || !!testId;
  if (!authReady) return <SafeAreaView style={s.safe}><StatusBar style="dark"/><View style={s.authWrap}><Text style={s.authBrand}>IndiHealth 360</Text><Text style={s.muted}>Restoring secure session…</Text></View></SafeAreaView>;
  if (!authUser || !authToken) return <SafeAreaView style={s.safe}><StatusBar style="dark"/><ScrollView contentContainerStyle={s.authWrap} keyboardShouldPersistTaps="handled"><View style={s.authMark}><HeartPulse color={COLORS.primary} size={30}/></View><Text style={s.authBrand}>IndiHealth 360</Text><Text style={s.authSubtitle}>Healthcare, connected.</Text><View style={s.authCard}><Text style={s.authTitle}>{authMode === 'login' ? 'Welcome back' : 'Create your account'}</Text><Text style={s.muted}>{authMode === 'login' ? 'Sign in to your patient account.' : 'Register as a patient to get started.'}</Text>{authMode === 'register' && <><Text style={s.authLabel}>Full name</Text><TextInput style={s.authInput} value={authName} onChangeText={setAuthName} placeholder="Your full name" autoCapitalize="words"/></>}<Text style={s.authLabel}>Email address</Text><TextInput style={s.authInput} value={authEmail} onChangeText={setAuthEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email"/><Text style={s.authLabel}>Password</Text><TextInput style={s.authInput} value={authPassword} onChangeText={setAuthPassword} placeholder={authMode === 'register' ? 'At least 10 characters' : 'Your password'} secureTextEntry autoCapitalize="none" autoComplete={authMode === 'register' ? 'new-password' : 'password'}/>{authMode === 'register' && <><Text style={s.authLabel}>Phone (optional)</Text><TextInput style={s.authInput} value={authPhone} onChangeText={setAuthPhone} placeholder="Phone number" keyboardType="phone-pad"/></>}{!!authError && <Text style={s.authError}>{authError}</Text>}<Pressable disabled={authBusy} style={[s.authButton,authBusy&&{opacity:0.6}]} onPress={submitAuth}><Text style={s.authButtonText}>{authBusy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'}</Text></Pressable><Pressable onPress={()=>{setAuthMode(authMode==='login'?'register':'login');setAuthError('')}}><Text style={s.authSwitch}>{authMode==='login' ? 'New to IndiHealth 360? Create an account' : 'Already registered? Sign in'}</Text></Pressable></View><Text style={s.authFoot}>Secure patient account access.</Text></ScrollView></SafeAreaView>;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {!hydrated ? <View style={s.loading}><Text style={s.muted}>Preparing your demo workspace…</Text></View> : activeDetail ? (providerId ? <ProviderDetail /> : <TestDetail />) : tab === 'Home' ? <HomeScreen /> : tab === 'Explore' ? <ExploreScreen /> : tab === 'Bookings' ? <BookingsScreen /> : <ProfileScreen />}
      </ScrollView>
      {!activeDetail && <View style={s.tabBar}>{([
        ['Home', Home], ['Explore', Search], ['Bookings', CalendarDays], ['Profile', UserRound],
      ] as const).map(([label, Icon]) => <Pressable key={label} onPress={() => { setProviderId(null); setTestId(null); setTab(label); }} style={s.tabItem}><Icon size={21} color={tab === label ? COLORS.primary : COLORS.muted} /><Text style={[s.tabLabel, tab === label && s.tabLabelActive]}>{label}</Text></Pressable>)}</View>}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  authWrap: { flexGrow: 1, justifyContent: 'center', padding: 24 }, authMark: { width: 62, height: 62, borderRadius: 20, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 14 }, authBrand: { fontSize: 26, fontWeight: '900', color: COLORS.secondary, textAlign: 'center' }, authSubtitle: { color: COLORS.muted, textAlign: 'center', marginTop: 5, marginBottom: 24 }, authCard: { backgroundColor: COLORS.white, borderRadius: 22, borderWidth: 1, borderColor: COLORS.border, padding: 20 }, authTitle: { fontSize: 21, fontWeight: '800', color: COLORS.secondary }, authLabel: { color: COLORS.secondary, fontSize: 11, fontWeight: '800', marginTop: 16, marginBottom: 7 }, authInput: { minHeight: 48, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 13, color: COLORS.secondary, backgroundColor: '#FAFCFB' }, authButton: { marginTop: 20, backgroundColor: COLORS.primary, minHeight: 50, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, authButtonText: { color: COLORS.white, fontWeight: '800' }, authSwitch: { color: COLORS.primary, textAlign: 'center', fontSize: 12, fontWeight: '700', marginTop: 18 }, authError: { color: COLORS.danger, fontSize: 11, marginTop: 12 }, authFoot: { textAlign: 'center', color: COLORS.muted, fontSize: 10, marginTop: 18 },
  safe: { flex: 1, backgroundColor: COLORS.surface }, content: { padding: 18, paddingBottom: 28 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  eyebrow: { fontSize: 9, fontWeight: '800', letterSpacing: 1.35, color: COLORS.primary },
  h1: { fontSize: 25, fontWeight: '800', color: COLORS.secondary, marginTop: 4 },
  muted: { fontSize: 12, color: COLORS.muted, marginTop: 4, lineHeight: 18 }, caption: { fontSize: 10, color: COLORS.muted, marginTop: 5 },
  avatar: { width: 44, height: 44, borderRadius: 16, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' }, avatarText: { fontWeight: '800', color: COLORS.primary },
  welcomeCard: { backgroundColor: COLORS.white, borderRadius: 22, padding: 18, flexDirection: 'row', alignItems: 'center', marginBottom: 14, borderWidth: 1, borderColor: COLORS.border },
  welcomeTitle: { fontSize: 20, fontWeight: '800', color: COLORS.secondary }, welcomeSubtitle: { fontSize: 12, color: COLORS.muted, marginTop: 5 }, welcomeHint: { fontSize: 11, fontWeight: '700', color: COLORS.primary, marginTop: 12 },
  welcomeIcon: { width: 54, height: 54, borderRadius: 19, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  searchBox: { backgroundColor: COLORS.white, borderRadius: 15, paddingHorizontal: 14, height: 50, flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 18, borderWidth: 1, borderColor: COLORS.border }, searchInput: { flex: 1, fontSize: 12, color: COLORS.secondary }, clear: { color: COLORS.primary, fontWeight: '700', fontSize: 11 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 11 }, sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.secondary }, link: { color: COLORS.primary, fontWeight: '800', fontSize: 12 },
  categoryList: { gap: 10 }, categoryCard: { minHeight: 76, borderRadius: 17, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 12 }, categoryIcon: { width: 45, height: 45, borderRadius: 14, backgroundColor: '#FFFFFFA8', alignItems: 'center', justifyContent: 'center' }, categoryTitle: { fontSize: 13, fontWeight: '800', color: COLORS.secondary }, categorySubtitle: { fontSize: 10, color: COLORS.muted, marginTop: 4 },
  quickActions: { flexDirection:'row', gap:8, marginBottom:14 },
  quickAction: { flex:1, minHeight:84, backgroundColor:COLORS.white, borderRadius:16, borderWidth:1, borderColor:COLORS.border, justifyContent:'center', alignItems:'center', gap:9, padding:9 },
  quickActionText: { fontSize:10, fontWeight:'800', color:COLORS.secondary, textAlign:'center' },
  insightCard: { backgroundColor:COLORS.white, borderRadius:17, borderWidth:1, borderColor:COLORS.border, paddingHorizontal:14, marginBottom:15 },
  insightRow: { flexDirection:'row', alignItems:'center', gap:11, paddingVertical:13 },
  insightIcon: { width:36, height:36, borderRadius:12, backgroundColor:COLORS.mint, alignItems:'center', justifyContent:'center' },
  insightValue: { fontSize:18, fontWeight:'800', color:COLORS.primary },
  insightDivider: { height:1, backgroundColor:COLORS.border },
  quickStats: { backgroundColor: COLORS.white, borderRadius: 17, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginTop: 17, marginBottom: 13, borderWidth: 1, borderColor: COLORS.border }, quickStat: { flex: 1, alignItems: 'center', gap: 4 }, quickNumber: { fontSize: 16, fontWeight: '800', color: COLORS.secondary }, quickLabel: { fontSize: 9, color: COLORS.muted }, statDivider: { width: 1, height: 38, backgroundColor: COLORS.border },
  providerCard: { backgroundColor: COLORS.white, borderRadius: 17, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border }, providerAvatar: { width: 51, height: 51, borderRadius: 17, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' }, providerInitials: { fontWeight: '800', fontSize: 16, color: COLORS.primary }, cardTitle: { fontSize: 13, fontWeight: '800', color: COLORS.secondary }, rating: { fontSize: 11, color: '#D99A2B', fontWeight: '800', marginTop: 5 }, price: { fontSize: 13, fontWeight: '800', color: COLORS.secondary }, cardTrailing: { alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  trustBanner: { backgroundColor: COLORS.mint, borderRadius: 17, padding: 15, flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 8 }, demoNotice: { fontSize: 9, color: COLORS.muted, lineHeight: 15, marginTop: 14, textAlign: 'center' },
  segmentRow: { flexDirection: 'row', gap: 7, marginBottom: 15 }, segment: { flex: 1, paddingVertical: 11, borderRadius: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' }, segmentActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary }, segmentText: { fontSize: 10, fontWeight: '700', color: COLORS.secondary }, segmentTextActive: { color: COLORS.white }, resultsMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  infoStrip: { backgroundColor: '#FFF2DF', padding: 12, borderRadius: 13, flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 13 }, infoText: { flex: 1, fontSize: 10, color: '#805A26', lineHeight: 15 }, testCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 13, flexDirection: 'row', gap: 11, alignItems: 'center', marginBottom: 10, borderWidth: 1, borderColor: COLORS.border }, testIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' }, empty: { textAlign: 'center', color: COLORS.muted, marginTop: 30, fontSize: 12 },
  bookingSummary: { backgroundColor: COLORS.mint, borderRadius: 17, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 15 }, bookingSummaryNumber: { fontSize: 28, fontWeight: '800', color: COLORS.primary }, bookingCard: { backgroundColor: COLORS.white, borderRadius: 17, padding: 15, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border }, bookingTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }, bookingId: { fontSize: 10, fontWeight: '800', color: COLORS.muted }, status: { fontSize: 10, fontWeight: '800', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, overflow: 'hidden' }, statusOk: { backgroundColor: '#DDF3EC', color: COLORS.primary }, statusPending: { backgroundColor: '#FFF2DF', color: '#A76B18' }, statusDone: { backgroundColor: '#EAF2FA', color: '#28627A' }, bookingMeta: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 10 }, emptyCard: { backgroundColor: COLORS.white, padding: 25, borderRadius: 18, alignItems: 'center', gap: 10 },
  profileCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 13, marginBottom: 18, borderWidth: 1, borderColor: COLORS.border }, petCard: { backgroundColor: COLORS.white, borderRadius: 15, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 9, borderWidth: 1, borderColor: COLORS.border }, petIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' }, formCard: { backgroundColor: COLORS.white, borderRadius: 17, padding: 15, marginBottom: 18, borderWidth: 1, borderColor: COLORS.border }, input: { backgroundColor: COLORS.surface, borderRadius: 11, padding: 13, marginTop: 13, color: COLORS.secondary, fontSize: 12 }, petTypeRow: { flexDirection: 'row', gap: 8, marginTop: 10 }, petType: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border }, petTypeActive: { backgroundColor: COLORS.mint, borderColor: COLORS.primary }, petTypeText: { fontSize: 11, color: COLORS.secondary, fontWeight: '700' }, petTypeTextActive: { color: COLORS.primary }, settingRow: { backgroundColor: COLORS.white, borderRadius: 13, padding: 15, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  prepCard: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, padding: 14, marginBottom: 12 }, bookingDetail: { marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, gap: 3 }, bookingActions: { flexDirection: 'row', gap: 9, marginTop: 14, justifyContent: 'flex-end' }, secondaryButton: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 13 }, secondaryButtonText: { color: COLORS.primary, fontWeight: '800', fontSize: 10 }, cancelButton: { borderWidth: 1, borderColor: '#F1D8D8', backgroundColor: '#FFF7F7', borderRadius: 10, paddingVertical: 9, paddingHorizontal: 13 }, cancelButtonText: { color: COLORS.danger, fontWeight: '800', fontSize: 10 },
  primaryButton: { backgroundColor: COLORS.primary, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 16 }, primaryButtonText: { color: COLORS.white, fontWeight: '800', fontSize: 12 }, backButton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }, detailHero: { backgroundColor: COLORS.white, borderRadius: 20, padding: 22, alignItems: 'center', marginTop: 12, marginBottom: 18, borderWidth: 1, borderColor: COLORS.border }, detailName: { fontSize: 19, fontWeight: '800', color: COLORS.secondary, marginTop: 13, textAlign: 'center' }, choiceRow: { flexDirection: 'row', gap: 7, marginBottom: 15 }, choice: { flex: 1, paddingVertical: 12, borderRadius: 11, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' }, choiceActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary }, choiceText: { fontSize: 9, fontWeight: '700', color: COLORS.secondary }, choiceTextActive: { color: COLORS.white }, slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 17 }, slot: { width: '31%', padding: 12, borderRadius: 11, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' }, slotActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary }, slotText: { fontSize: 10, fontWeight: '700', color: COLORS.secondary }, slotTextActive: { color: COLORS.white }, modeRow: { flexDirection: 'row', gap: 10, marginBottom: 16 }, modeCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 7 }, modeActive: { borderColor: COLORS.primary, backgroundColor: '#EFF9F6' }, totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingVertical: 15, borderTopWidth: 1, borderTopColor: COLORS.border }, totalPrice: { fontSize: 22, fontWeight: '800', color: COLORS.secondary }, loading: { padding: 35, alignItems: 'center' },
  tabBar: { height: 68, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.border, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }, tabItem: { alignItems: 'center', gap: 4, flex: 1 }, tabLabel: { fontSize: 9, color: COLORS.muted, fontWeight: '600' }, tabLabelActive: { color: COLORS.primary, fontWeight: '800' },
});
