export type CareType = 'human' | 'veterinary' | 'diagnostics';
export type BookingStatus = 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
export type Appointment = {
  id: string; patient: string; provider: string; specialty: string; date: string;
  time: string; mode: 'Video' | 'Clinic' | 'Home collection' | 'Lab visit'; status: BookingStatus; amount: number;
};
export type Provider = { id: string; name: string; specialty: string; experience: string; rating: number; reviews: number; fee: number; category: CareType; initials: string; location: string; available: string };
export type DiagnosticTest = { id: string; name: string; description: string; price: number; turnaround: string; category: string };
export const COLORS = { primary: '#087C70', secondary: '#123B50', mint: '#DDF3EC', surface: '#F3F7F6', white: '#FFFFFF', accent: '#E8A443', ink: '#18323B', muted: '#71838A', border: '#E3ECE9', danger: '#C65353', blue: '#EAF2FA' };
export const providers: Provider[] = [
  { id:'dr1', name:'Dr. Priya Menon', specialty:'General Physician', experience:'8 years experience', rating:4.8, reviews:520, fee:600, category:'human', initials:'PM', location:'IndiCare Clinic · 2.4 km', available:'Today, 10:00 AM' },
  { id:'dr2', name:'Dr. Arjun Rao', specialty:'Veterinary Specialist', experience:'7 years experience', rating:4.7, reviews:310, fee:500, category:'veterinary', initials:'AR', location:'Paws & Care · 3.1 km', available:'Today, 11:30 AM' },
  { id:'dr3', name:'Dr. Neha Kapoor', specialty:'Dermatologist', experience:'11 years experience', rating:4.9, reviews:680, fee:800, category:'human', initials:'NK', location:'SkinWell Centre · 4.0 km', available:'Tomorrow, 9:30 AM' },
  { id:'dr4', name:'Dr. Kabir Shah', specialty:'Veterinary Surgeon', experience:'9 years experience', rating:4.8, reviews:240, fee:700, category:'veterinary', initials:'KS', location:'PetLife Hospital · 5.2 km', available:'Tomorrow, 12:00 PM' }
];
export const tests: DiagnosticTest[] = [
  { id:'t1', name:'Complete Blood Count (CBC)', description:'Routine blood health screening', price:450, turnaround:'Same day', category:'Blood' },
  { id:'t2', name:'Thyroid Profile (T3, T4, TSH)', description:'Thyroid function assessment', price:750, turnaround:'24 hours', category:'Hormones' },
  { id:'t3', name:'Lipid Profile', description:'Cholesterol and cardiovascular risk markers', price:650, turnaround:'Same day', category:'Blood' },
  { id:'t4', name:'Vitamin D (25-OH)', description:'Vitamin D level measurement', price:900, turnaround:'24 hours', category:'Vitamins' }
];
export const initialAppointments: Appointment[] = [
  { id:'IH-2048', patient:'Jiya Seekary', provider:'Dr. Priya Menon', specialty:'General Physician', date:'18 Nov 2026', time:'10:00 AM', mode:'Video', status:'Confirmed', amount:600 },
  { id:'IH-2049', patient:'Jiya Seekary', provider:'Paws & Care Diagnostics', specialty:'Pet wellness panel', date:'20 Nov 2026', time:'11:30 AM', mode:'Home collection', status:'Pending', amount:1200 },
  { id:'IH-2032', patient:'Jiya Seekary', provider:'Dr. Neha Kapoor', specialty:'Dermatologist', date:'12 Nov 2026', time:'04:00 PM', mode:'Clinic', status:'Completed', amount:800 }
];

export * from './api';
