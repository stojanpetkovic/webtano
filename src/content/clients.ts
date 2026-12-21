// The logo wall on the projects page: every client site, each logo linking to the live site.
// Logos come from the clients' own sites and are drawn for a light background.

export interface Client {
  name: string;
  url: string;
  /** Under public/clients. Without one, the page sets the name in type, as the client's own site does. */
  logo?: { src: string; width: number; height: number };
}

export const clients: Client[] = [
  { name: 'Tree Jaws', url: 'https://treejaws.com', logo: { src: '/clients/tree-jaws.webp', width: 543, height: 400 } },
  { name: 'Mahalo Tree Service', url: 'https://mahalotreeservice.com', logo: { src: '/clients/mahalo-tree-service.webp', width: 640, height: 297 } },
  { name: 'SF Tree Removal', url: 'https://sftreeremoval.com', logo: { src: '/clients/sf-tree-removal.webp', width: 640, height: 227 } },
  { name: 'Erić Dental Centar', url: 'https://zubarpancevo.com', logo: { src: '/clients/eric-dental-centar.webp', width: 640, height: 303 } },
  { name: 'Care Trans', url: 'https://prevozpacijenatacaretrans.rs', logo: { src: '/clients/care-trans.webp', width: 160, height: 160 } },
  { name: 'Family Garden', url: 'https://family-garden.rs', logo: { src: '/clients/family-garden.webp', width: 640, height: 179 } },
  { name: 'Fight Hydration', url: 'https://fighthydration.co', logo: { src: '/clients/fight-hydration.webp', width: 640, height: 137 } },
  { name: 'Kako se pravi', url: 'https://kakosepravi.com', logo: { src: '/clients/kako-se-pravi.webp', width: 299, height: 87 } },
  { name: 'Kožna obuća', url: 'https://koznaobuca.com' },
];
