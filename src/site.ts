export const site = {
  name: 'Farrel Amirta Irbah',
  // Cloudflare Pages default. Swap for the custom domain once DNS + CAA are set.
  origin: 'https://farrelirbah.pages.dev',
  role: 'Computer science undergraduate, Universitas Diponegoro',
  location: 'Semarang, Indonesia',
  // Deliberately no phone number: see section 4 of the brief. Consider a forwarding
  // alias here so it can be burned if it starts collecting spam.
  email: 'farrelamirtairbah27@gmail.com',
  github: 'https://github.com/FarrelIrbah',
  linkedin: 'https://linkedin.com/in/farrelamirtairbah',
} as const;

export const nav = [
  { href: '/work', label: 'work' },
  { href: '/notes', label: 'notes' },
  { href: '/now', label: 'now' },
] as const;

/**
 * One byte-identical JSON-LD block on every page, so the CSP needs exactly one
 * script hash rather than one per route. Kept as a string, not JSON.stringify of an
 * object, because the hash must be stable across builds.
 */
export const personJsonLd = `{"@context":"https://schema.org","@type":"Person","name":"Farrel Amirta Irbah","url":"${site.origin}","email":"mailto:${site.email}","jobTitle":"Software engineer","address":{"@type":"PostalAddress","addressLocality":"Semarang","addressCountry":"ID"},"alumniOf":{"@type":"CollegeOrUniversity","name":"Universitas Diponegoro"},"knowsAbout":["Software engineering","Computer vision","Agent-based modelling","Quantitative finance"],"sameAs":["${site.github}","${site.linkedin}"]}`;
