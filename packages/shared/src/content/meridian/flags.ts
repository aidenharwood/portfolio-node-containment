export const PASS = {
  relayFloors: 'pass:relay-floors',
  countRoom: 'pass:count-room',
  holding: 'pass:customs-holding',
  quayside: 'pass:quayside-upper',
  clinic: 'pass:c4',
  simDen: 'pass:sim-den',
  works: 'pass:w1',
  bunkLoft: 'pass:bunk-loft',
  evictions: 'pass:evictions',
  complaints: 'pass:relay-complaints',
  roof: 'pass:relay-roof',
} as const;

export const DOOR = {
  yard: 'reception:yard',
  workshop: 'reception:workshop',
  infirmary: 'reception:infirmary',
  range: 'reception:range',
  cashier: 'reception:cashier',
  records: 'reception:records',
  boat: 'reception:boat',
} as const;

export const CHOSE = {
  drumDuchess: 'delicates:duchess',
  drumKevin: 'delicates:kevin',
  drumChair: 'delicates:madam-chair',
  bowlSent: 'bowl:sent-soup',
  bowlQuiet: 'bowl:kept-quiet',
  dogRelieved: 'good-dog:relieved',
  dogStays: 'good-dog:stays',
  plantQuay: 'balcony:quay',
  plantHome: 'balcony:home',
  boatDocked: 'third-boat:docked',
  boatSails: 'third-boat:sails',
  dreamKey: 'dream:key-under-mat',
  dreamLocked: 'dream:locked',
  sevenSung: 'block-seven:sung',
  sevenFiled: 'block-seven:filed',
  landlordNamed: 'landlord:named',
  landlordStruck: 'landlord:struck',
} as const;
