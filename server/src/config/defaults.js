// Default shop settings. Saved values override these field by field.
import { WHATSAPP } from '../templates/whatsapp.js';
import { SIGNATURE } from './signature.js';

export const DEFAULT_SETTINGS = {
  shop: {
    name: 'SHRI SANJAY JEWELLERS',
    tagline: 'Shri Sarraf · Fine Gold & Silver Jewellery · BIS Hallmarked',
    address: 'Floor 1, Building No. 22, Sihari, Baboo Rammudela, Sonha Bazar, Sonha, Distt. Basti, Uttar Pradesh - 272190',
    phone: '9988855571',
    email: 'ssj.bst@gmail.com',
    gstin: '09EANPK1505B1Z0',
    pan: 'EANPK1505B',
    proprietor: 'Sanjay Kumar',
    website: 'shrisarraf.com',
    state_name: 'Uttar Pradesh',
    state_code: '09',
    logo: '/logo.svg',
    // owner's signature: a PNG data URL uploaded in Settings (only served to logged-in users), printed in the sign box
    signature: SIGNATURE,
  },
  bank: {
    account_name: 'SHRI SANJAY JEWELLERS',
    bank: 'HDFC Bank',
    account_no: '50200116649361',
    ifsc: 'HDFC0009598',
    branch: 'Pandey Bazar, Basti',
  },
  upi: { id: '', payee: '', qr: true },
  gst: { rate_bp: 300, hsn_gold: '711319', hsn_silver: '711311' },
  oldgold: { default_cut_type: 'pct', default_cut: '2', default_test: 'XRF' },
  // number_style 'year' = 2026/061, 'prefix' = SS/26-27/0001
  bill: {
    number_style: 'year',
    invoice_start: 1,
    invoice_prefix: 'SS',
    quotation_prefix: 'QT',
    purchase_prefix: 'PV',
    credit_prefix: 'CN',
    advance_prefix: 'AD',
    receipt_prefix: 'RC',
    quotation_valid_days: 3,
    // 0 = owner can edit a bill any day (as before); N = only within N days of the bill date
    edit_days: 0,
    // round shop seal (drawn from the shop name and town) in the sign box
    stamp: true,
    format: 'a4',
    declaration: 'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.',
    terms: [
      'Har gehna BIS hallmark (HUID) ke saath hai. HUID bill par likha hai.',
      'Bill ke saath hi gehna exchange / wapsi hoga. Toota ya badla hua gehna, stone ka nuksaan, ya polish ka ghisna is mein nahi aata.',
      'Exchange par us din ka rate lagega. Making, stone aur hallmark charge wapas nahi hote. GST niyam ke hisaab se.',
      'Purane gold ki value testing (XRF / kasauti) ke baad net weight aur purity par, wastage/cut kaat kar.',
      'Saare vivad sirf apne zile ke nyayalay mein.',
      'Thank you for doing business with us.',
    ].join('\n'),
    assurance: [
      'Shuddhta (purity) ki guarantee: bill par likhi karat ke hisaab se.',
      'HUID number BIS Care app mein daal kar gehne ki jaanch khud kar sakte hain.',
      'Weight bill par 0.001 gram tak likha hai; gehna lete waqt saamne taula gaya.',
    ].join('\n'),
    whatsapp: WHATSAPP.bill,
  },
  // default_rate: % per month (basis points) put in the new-girvi form; 0 = type it each time
  girvi: { allow_new: false, default_rate: 0, method: 'month', min_months: 1, overdue_months: 12, reminder: WHATSAPP.girvi },
  udhaar: { due_days: 30, remind_every_days: 7, reminder: WHATSAPP.udhaar, promise_reminder: WHATSAPP.promise },
  // pan_basis 'cash' = PAN only when the cash in one bill is above pan_limit; 'bill' = when the bill total is above it
  rules: { cash_limit: 20000000, pan_limit: 20000000, pan_basis: 'cash', staff_discount_limit: 100000 },
  // Rate board: typing 24K fills these purities as a % of the 24K rate (basis points)
  rate_auto: { '22K': 9160, '18K': 7500, '14K': 5850 },
  security: { require_2fa: true, lock_attempts: 5, lock_minutes: 60 },
  system: { maintenance: false, maintenance_message: 'Software par kaam chal raha hai. Thodi der baad aayein.', backup_alert_hours: 36 },
};
