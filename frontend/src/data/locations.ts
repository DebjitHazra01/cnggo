export interface CityHub {
  name: string;
  region: string;
  lat: number;
  lng: number;
  avgRate?: number;
}

export interface CityGroup {
  group: string;
  cities: CityHub[];
}

export const CITY_HUB_GROUPS: CityGroup[] = [
  {
    group: 'West Bengal',
    cities: [
      { name: 'Kolkata', region: 'West Bengal', lat: 22.5726, lng: 88.3639, avgRate: 103.0 },
      { name: 'Howrah', region: 'West Bengal', lat: 22.5958, lng: 88.2636, avgRate: 105.0 },
      { name: 'Dankuni', region: 'West Bengal', lat: 22.6782, lng: 88.2878, avgRate: 105.0 },
      { name: 'Durgapur', region: 'West Bengal', lat: 23.5204, lng: 87.3119, avgRate: 103.0 },
      { name: 'Asansol', region: 'West Bengal', lat: 23.6739, lng: 86.9524, avgRate: 103.0 },
      { name: 'Siliguri', region: 'West Bengal', lat: 26.7271, lng: 88.3953 },
    ],
  },
  {
    group: 'Delhi NCR',
    cities: [
      { name: 'Delhi', region: 'Delhi NCR', lat: 28.6139, lng: 77.209 },
      { name: 'Noida', region: 'Delhi NCR', lat: 28.5355, lng: 77.391 },
      { name: 'Gurugram', region: 'Delhi NCR', lat: 28.4595, lng: 77.0266 },
      { name: 'Ghaziabad', region: 'Delhi NCR', lat: 28.6692, lng: 77.4538 },
      { name: 'Faridabad', region: 'Delhi NCR', lat: 28.4089, lng: 77.3178 },
      { name: 'Greater Noida', region: 'Delhi NCR', lat: 28.4744, lng: 77.504 },
    ],
  },
  {
    group: 'Maharashtra',
    cities: [
      { name: 'Mumbai', region: 'Maharashtra', lat: 19.076, lng: 72.8777, avgRate: 91.5 },
      { name: 'Pune', region: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
      { name: 'Navi Mumbai', region: 'Maharashtra', lat: 19.033, lng: 73.0297, avgRate: 91.5 },
      { name: 'Pimpri-Chinchwad', region: 'Maharashtra', lat: 18.6298, lng: 73.7997 },
      { name: 'Thane', region: 'Maharashtra', lat: 19.2183, lng: 72.9781, avgRate: 91.5 },
      { name: 'Nashik', region: 'Maharashtra', lat: 19.9975, lng: 73.7898 },
      { name: 'Nagpur', region: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
    ],
  },
  {
    group: 'Gujarat',
    cities: [
      { name: 'Ahmedabad', region: 'Gujarat', lat: 23.0225, lng: 72.5714 },
      { name: 'Surat', region: 'Gujarat', lat: 21.1702, lng: 72.8311 },
      { name: 'Vadodara', region: 'Gujarat', lat: 22.3072, lng: 73.1812 },
      { name: 'Rajkot', region: 'Gujarat', lat: 22.3039, lng: 70.8022 },
      { name: 'Gandhinagar', region: 'Gujarat', lat: 23.2156, lng: 72.6369 },
    ],
  },
  {
    group: 'Uttar Pradesh',
    cities: [
      { name: 'Lucknow', region: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
      { name: 'Kanpur', region: 'Uttar Pradesh', lat: 26.4499, lng: 80.3319 },
      { name: 'Agra', region: 'Uttar Pradesh', lat: 27.1767, lng: 78.0081 },
      { name: 'Varanasi', region: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739 },
      { name: 'Meerut', region: 'Uttar Pradesh', lat: 28.9845, lng: 77.7064 },
      { name: 'Prayagraj', region: 'Uttar Pradesh', lat: 25.4358, lng: 81.8463 },
    ],
  },
  {
    group: 'Karnataka, Tamil Nadu & Telangana',
    cities: [
      { name: 'Bengaluru', region: 'Karnataka', lat: 12.9716, lng: 77.5946 },
      { name: 'Mysuru', region: 'Karnataka', lat: 12.2958, lng: 76.6394 },
      { name: 'Chennai', region: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
      { name: 'Coimbatore', region: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
      { name: 'Hyderabad', region: 'Telangana', lat: 17.385, lng: 78.4867 },
      { name: 'Vijayawada', region: 'Andhra Pradesh', lat: 16.5062, lng: 80.648 },
    ],
  },
  {
    group: 'Central, North & South India',
    cities: [
      { name: 'Jaipur', region: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
      { name: 'Indore', region: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
      { name: 'Bhopal', region: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
      { name: 'Kochi', region: 'Kerala', lat: 9.9312, lng: 76.2673 },
      { name: 'Chandigarh', region: 'Punjab / Haryana', lat: 30.7333, lng: 76.7794 },
      { name: 'Patna', region: 'Bihar', lat: 25.5941, lng: 85.1376 },
    ],
  },
  {
    group: 'International CNG Hubs',
    cities: [
      { name: 'Dhaka', region: 'Bangladesh', lat: 23.8103, lng: 90.4125 },
      { name: 'Rome', region: 'Italy', lat: 41.9028, lng: 12.4964 },
      { name: 'Milan', region: 'Italy', lat: 45.4642, lng: 9.19 },
      { name: 'Karachi', region: 'Pakistan', lat: 24.8607, lng: 67.0011 },
      { name: 'Jakarta', region: 'Indonesia', lat: -6.2088, lng: 106.8456 },
      { name: 'Buenos Aires', region: 'Argentina', lat: -34.6037, lng: -58.3816 },
    ],
  },
];

export interface HighwayCorridor {
  id: string;
  name: string;
  highway: string;
  distanceLabel: string;
  midpointLat: number;
  midpointLng: number;
  description: string;
}

export const HIGHWAY_CORRIDORS: HighwayCorridor[] = [
  {
    id: 'kolkata-durgapur',
    name: 'Kolkata to Durgapur',
    highway: 'NH-19 (Delhi Rd)',
    distanceLabel: '170 km',
    midpointLat: 22.95,
    midpointLng: 87.95,
    description: 'Covers Bally, Dankuni, Singur, Bardhaman, and Durgapur CNG corridor.',
  },
  {
    id: 'mumbai-pune',
    name: 'Mumbai to Pune',
    highway: 'Expressway',
    distanceLabel: '148 km',
    midpointLat: 18.78,
    midpointLng: 73.35,
    description: 'Navi Mumbai, Panvel, Khalapur, Lonavala, and Pimpri-Chinchwad outlets.',
  },
  {
    id: 'delhi-jaipur',
    name: 'Delhi to Jaipur',
    highway: 'NH-48',
    distanceLabel: '280 km',
    midpointLat: 27.95,
    midpointLng: 76.42,
    description: 'Gurugram, Manesar, Neemrana, Behror, and Jaipur highway pumps.',
  },
  {
    id: 'delhi-agra',
    name: 'Delhi to Agra',
    highway: 'Yamuna Expy',
    distanceLabel: '233 km',
    midpointLat: 27.85,
    midpointLng: 77.68,
    description: 'Greater Noida, Jewar, Mathura, and Agra expressway CNG stations.',
  },
  {
    id: 'ahmedabad-vadodara',
    name: 'Ahmedabad to Vadodara',
    highway: 'NE-1',
    distanceLabel: '111 km',
    midpointLat: 22.68,
    midpointLng: 72.88,
    description: 'High-frequency Gujarat GGL / Adani CNG expressway corridor.',
  },
  {
    id: 'bengaluru-mysuru',
    name: 'Bengaluru to Mysuru',
    highway: 'NH-275',
    distanceLabel: '145 km',
    midpointLat: 12.63,
    midpointLng: 77.16,
    description: 'Ramanagara, Channapatna, Mandya, and Mysuru CNG refueling corridor.',
  },
];

export interface GasOperatorNetwork {
  slug: string;
  name: string;
  regionBadge: string;
  keyAreas: string;
  keywords: string[];
  scanLat: number;
  scanLng: number;
  scanCity: string;
}

export const GAS_OPERATORS: GasOperatorNetwork[] = [
  {
    slug: 'indianoil',
    name: 'IndianOil (IOCL)',
    regionBadge: 'Pan-India (Highways & Metros)',
    keyAreas: 'Delhi NCR, Kolkata, Mumbai, Pune, Bengaluru, Hyderabad, Chennai, Jaipur, Lucknow & National Highways',
    keywords: ['indianoil', 'indian oil', 'iocl'],
    scanLat: 22.65,
    scanLng: 88.34,
    scanCity: 'Kolkata / Howrah',
  },
  {
    slug: 'bpcl',
    name: 'Bharat Petroleum (BPCL)',
    regionBadge: 'Pan-India (Expressways & Cities)',
    keyAreas: 'Maharashtra, West Bengal, Gujarat, UP, Haryana, Rajasthan, Karnataka, Telangana & MP',
    keywords: ['bharat petroleum', 'bpcl'],
    scanLat: 22.6337,
    scanLng: 88.378,
    scanCity: 'Kolkata',
  },
  {
    slug: 'hpcl',
    name: 'Hindustan Petroleum (HPCL)',
    regionBadge: 'Pan-India (Urban & Highways)',
    keyAreas: 'Mumbai, Pune, Delhi NCR, Hyderabad, Ahmedabad, Surat, Visakhapatnam & Kanpur',
    keywords: ['hindustan petroleum', 'hpcl', 'hp petrol'],
    scanLat: 19.1192,
    scanLng: 72.8826,
    scanCity: 'Mumbai',
  },
  {
    slug: 'bgcl',
    name: 'Bengal Gas Company Limited (BGCL)',
    regionBadge: 'Kolkata, Howrah & Hooghly',
    keyAreas: 'Kolkata, Howrah, Salt Lake, New Town, Dum Dum, Belgachia, Barrackpore & Hooghly',
    keywords: ['bgcl', 'bengal gas'],
    scanLat: 22.5903,
    scanLng: 88.412,
    scanCity: 'Kolkata',
  },
  {
    slug: 'igl',
    name: 'IGL (Indraprastha Gas Limited)',
    regionBadge: 'Delhi NCR, Haryana, Rajasthan, UP',
    keyAreas: 'Delhi, Noida, Greater Noida, Ghaziabad, Gurugram, Rewari, Karnal, Meerut, Muzaffarnagar, Kanpur',
    keywords: ['indraprastha', 'igl'],
    scanLat: 28.6139,
    scanLng: 77.209,
    scanCity: 'New Delhi',
  },
  {
    slug: 'mgl',
    name: 'MGL (Mahanagar Gas Limited)',
    regionBadge: 'Mumbai MMR & Maharashtra',
    keyAreas: 'Mumbai, Thane, Navi Mumbai, Mira-Bhayandar, Kalyan, Dombivli, Raigad',
    keywords: ['mahanagar', 'mgl'],
    scanLat: 19.0653,
    scanLng: 72.8681,
    scanCity: 'Mumbai',
  },
  {
    slug: 'atgl',
    name: 'Adani Total Gas (ATGL)',
    regionBadge: 'Pan-India (Gujarat, Haryana, UP, MP, Karnataka)',
    keyAreas: 'Ahmedabad, Vadodara, Faridabad, Palwal, Khurja, Mathura, Surendranagar, Durgapur',
    keywords: ['adani', 'atgl'],
    scanLat: 23.0225,
    scanLng: 72.5714,
    scanCity: 'Ahmedabad',
  },
  {
    slug: 'ggl',
    name: 'Gujarat Gas Limited (GGL)',
    regionBadge: 'Gujarat, Maharashtra, Punjab, MP, Rajasthan',
    keyAreas: 'Surat, Bharuch, Ankleshwar, Vapi, Valsad, Navsari, Rajkot, Bhavnagar, Jamnagar, Thane Rural',
    keywords: ['gujarat gas', 'ggl'],
    scanLat: 21.1702,
    scanLng: 72.8311,
    scanCity: 'Surat',
  },
  {
    slug: 'mngl',
    name: 'MNGL (Maharashtra Natural Gas)',
    regionBadge: 'Pune & Western Maharashtra',
    keyAreas: 'Pune, Pimpri-Chinchwad, Chakan, Talegaon, Hinjewadi, Nashik, Sindhudurg',
    keywords: ['mngl', 'maharashtra natural gas'],
    scanLat: 18.5204,
    scanLng: 73.8567,
    scanCity: 'Pune',
  },
  {
    slug: 'torrent',
    name: 'Torrent Gas',
    regionBadge: 'UP, Gujarat, Maharashtra, Punjab, Tamil Nadu, Telangana',
    keyAreas: 'Jaipur, Alwar, Moradabad, Varanasi, Gorakhpur, Chennai, Pune District',
    keywords: ['torrent'],
    scanLat: 26.9124,
    scanLng: 75.7873,
    scanCity: 'Jaipur',
  },
  {
    slug: 'gail',
    name: 'GAIL Gas Limited',
    regionBadge: 'Pan-India',
    keyAreas: 'Bengaluru, Meerut, Taj Trapezium Zone, Sonepat, Dewas, Kota',
    keywords: ['gail'],
    scanLat: 12.9716,
    scanLng: 77.5946,
    scanCity: 'Bengaluru',
  },
  {
    slug: 'global-osm',
    name: 'International & OpenStreetMap CNG Networks',
    regionBadge: 'Worldwide (Europe, Asia, Americas)',
    keyAreas: 'Metano (Italy), RPGCL (Bangladesh), SSGC/SNGPL (Pakistan), Global CNG Fuel Stations',
    keywords: ['metano', 'cng fuel station', 'সি এন জি'],
    scanLat: 41.9028,
    scanLng: 12.4964,
    scanCity: 'Rome',
  },
];
