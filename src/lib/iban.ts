/** IBAN format, length per country and MOD-97 check digits. */

/** Total IBAN length per country (ISO 13616 registry). */
export const COUNTRIES: Record<string, { name: string; length: number }> = {
  AD: { name: "Andorra", length: 24 }, AT: { name: "Austria", length: 20 }, BE: { name: "Belgio", length: 16 }, BG: { name: "Bulgaria", length: 22 },
  CH: { name: "Svizzera", length: 21 }, CY: { name: "Cipro", length: 28 }, CZ: { name: "Cechia", length: 24 },
  DE: { name: "Germania", length: 22 }, DK: { name: "Danimarca", length: 18 }, EE: { name: "Estonia", length: 20 },
  ES: { name: "Spagna", length: 24 }, FI: { name: "Finlandia", length: 18 }, FR: { name: "Francia", length: 27 },
  GB: { name: "Regno Unito", length: 22 }, GI: { name: "Gibilterra", length: 23 }, GR: { name: "Grecia", length: 27 }, HR: { name: "Croazia", length: 21 },
  HU: { name: "Ungheria", length: 28 }, IE: { name: "Irlanda", length: 22 }, IS: { name: "Islanda", length: 26 },
  IT: { name: "Italia", length: 27 }, LI: { name: "Liechtenstein", length: 21 }, LT: { name: "Lituania", length: 20 },
  LU: { name: "Lussemburgo", length: 20 }, LV: { name: "Lettonia", length: 21 }, MC: { name: "Monaco", length: 27 },
  MT: { name: "Malta", length: 31 }, NL: { name: "Paesi Bassi", length: 18 }, NO: { name: "Norvegia", length: 15 },
  PL: { name: "Polonia", length: 28 }, PT: { name: "Portogallo", length: 25 }, RO: { name: "Romania", length: 24 },
  SE: { name: "Svezia", length: 24 }, SI: { name: "Slovenia", length: 19 }, SK: { name: "Slovacchia", length: 24 },
  SM: { name: "San Marino", length: 27 }, VA: { name: "Città del Vaticano", length: 22 },
  AE: { name: "Emirati Arabi Uniti", length: 23 }, AL: { name: "Albania", length: 28 }, AZ: { name: "Azerbaigian", length: 28 },
  BA: { name: "Bosnia ed Erzegovina", length: 20 }, BH: { name: "Bahrein", length: 22 }, BI: { name: "Burundi", length: 27 },
  BR: { name: "Brasile", length: 29 }, BY: { name: "Bielorussia", length: 28 }, CR: { name: "Costa Rica", length: 22 },
  DJ: { name: "Gibuti", length: 27 }, DO: { name: "Repubblica Dominicana", length: 28 }, EG: { name: "Egitto", length: 29 },
  FK: { name: "Isole Falkland", length: 18 }, FO: { name: "Isole Fær Øer", length: 18 }, GE: { name: "Georgia", length: 22 },
  GL: { name: "Groenlandia", length: 18 }, GT: { name: "Guatemala", length: 28 }, HN: { name: "Honduras", length: 28 },
  IL: { name: "Israele", length: 23 }, IQ: { name: "Iraq", length: 23 }, JO: { name: "Giordania", length: 30 },
  KW: { name: "Kuwait", length: 30 }, KZ: { name: "Kazakistan", length: 20 }, LB: { name: "Libano", length: 28 },
  LC: { name: "Santa Lucia", length: 32 }, LY: { name: "Libia", length: 25 }, MD: { name: "Moldavia", length: 24 },
  ME: { name: "Montenegro", length: 22 }, MK: { name: "Macedonia del Nord", length: 19 }, MN: { name: "Mongolia", length: 20 },
  MR: { name: "Mauritania", length: 27 }, MU: { name: "Mauritius", length: 30 }, NI: { name: "Nicaragua", length: 28 },
  OM: { name: "Oman", length: 23 }, PK: { name: "Pakistan", length: 24 }, PS: { name: "Palestina", length: 29 },
  QA: { name: "Qatar", length: 29 }, RS: { name: "Serbia", length: 22 }, RU: { name: "Russia", length: 33 },
  SA: { name: "Arabia Saudita", length: 24 }, SC: { name: "Seychelles", length: 31 }, SD: { name: "Sudan", length: 18 },
  SO: { name: "Somalia", length: 23 }, ST: { name: "São Tomé e Príncipe", length: 25 }, SV: { name: "El Salvador", length: 28 },
  TL: { name: "Timor Est", length: 23 }, TN: { name: "Tunisia", length: 24 }, TR: { name: "Turchia", length: 26 },
  UA: { name: "Ucraina", length: 29 }, VG: { name: "Isole Vergini Britanniche", length: 24 }, XK: { name: "Kosovo", length: 20 },
  YE: { name: "Yemen", length: 30 },
};

/** ISO 7064 MOD-97-10, computed digit by digit so it works for any length. */
function mod97(iban: string): number {
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const digits = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of digits) remainder = (remainder * 10 + Number(d)) % 97;
  }
  return remainder;
}

export function checkIban(iban: string): { valid: boolean; reason: string } {
  const country = COUNTRIES[iban.slice(0, 2)];
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) return { valid: false, reason: "Formato non valido: servono 2 lettere, 2 cifre di controllo e il codice del conto." };
  if (!country) return { valid: false, reason: "Codice paese non riconosciuto." };
  if (iban.length !== country.length) return { valid: false, reason: `Lunghezza errata per ${country.name}: attesi ${country.length} caratteri, inseriti ${iban.length}.` };
  if (mod97(iban) !== 1) return { valid: false, reason: "Le cifre di controllo (MOD-97) non corrispondono." };
  return { valid: true, reason: `Cifre di controllo corrette (${iban.length} caratteri).` };
}
