export const SEED_LISTINGS = [
  { id: 'l1', name: 'Mithu', species: 'Cats', breed: 'Persian mix', age: '1 yr 2 mo', gender: 'Female', place: 'Dhanmondi, Dhaka', shelter: 'Paws Dhaka', health: 'Vaccinated, spayed', desc: 'Gentle and litter trained. Loves sunny windows and being brushed.', g: ['#FFE2D2', '#F7B79C'] },
  { id: 'l2', name: 'Bruno', species: 'Dogs', breed: 'German Shepherd', age: '2 yr', gender: 'Male', place: 'Uttara, Dhaka', shelter: 'Care & Rescue', health: 'Vaccinated, neutered', desc: 'Calm with people, needs a yard or two good walks a day.', g: ['#DCEBE0', '#A9CFB7'] },
  { id: 'l3', name: 'Kaju', species: 'Dogs', breed: 'Local (Deshi)', age: '8 mo', gender: 'Male', place: 'Mirpur, Dhaka', shelter: 'Street Friends', health: 'First vaccine done', desc: 'Playful rescue pup, friendly with children and other dogs.', g: ['#FFE9C9', '#F3C27C'] },
  { id: 'l4', name: 'Tuktuki', species: 'Cats', breed: 'Domestic short hair', age: '6 mo', gender: 'Female', place: 'Chattogram', shelter: 'Meow Home', health: 'Vaccinated', desc: 'Chatty little one who follows you from room to room.', g: ['#E4E2FF', '#B9B4F0'] },
  { id: 'l5', name: 'Raja', species: 'Dogs', breed: 'Golden Retriever', age: '3 yr', gender: 'Male', place: 'Banani, Dhaka', shelter: 'Happy Paws', health: 'Vaccinated, neutered', desc: 'Family dog, house trained, knows sit and shake.', g: ['#FFE1E6', '#F3A8B4'] },
  { id: 'l6', name: 'Momo', species: 'Others', breed: 'Dutch rabbit', age: '1 yr', gender: 'Female', place: 'Sylhet', shelter: 'Little Friends', health: 'Healthy', desc: 'Quiet, litter trained, comes with her hutch and hay.', g: ['#E3F3F7', '#A9D6E2'] },
];

export const HOME_PETS = [
  { id: 'l1', name: 'Mithu', type: 'Cats', breed: 'Persian mix', age: '1 yr 2 mo', place: 'Dhanmondi, Dhaka', g: ['#FFE2D2', '#F7B79C'], shelter: 'Paws Dhaka' },
  { id: 'l2', name: 'Bruno', type: 'Dogs', breed: 'German Shepherd', age: '2 yr', place: 'Uttara, Dhaka', g: ['#DCEBE0', '#A9CFB7'], shelter: 'Care & Rescue' },
  { id: 'l3', name: 'Kaju', type: 'Dogs', breed: 'Local (Deshi)', age: '8 mo', place: 'Mirpur, Dhaka', g: ['#FFE9C9', '#F3C27C'], shelter: 'Street Friends' },
  { id: 'l4', name: 'Tuktuki', type: 'Cats', breed: 'Domestic short hair', age: '6 mo', place: 'Chattogram', g: ['#E4E2FF', '#B9B4F0'], shelter: 'Meow Home' },
  { id: 'l5', name: 'Raja', type: 'Dogs', breed: 'Golden Retriever', age: '3 yr', place: 'Banani, Dhaka', g: ['#FFE1E6', '#F3A8B4'], shelter: 'Happy Paws' },
  { id: 'l6', name: 'Momo', type: 'Others', breed: 'Rabbit — Dutch', age: '1 yr', place: 'Sylhet', g: ['#E3F3F7', '#A9D6E2'], shelter: 'Little Friends' },
];

export const SEED_NOTIFICATIONS = [
  { id: 'n1', title: 'Your adoption request was approved', body: 'Paws Dhaka approved your request for Mithu. Call them to arrange the meeting.', at: '2026-11-27', read: false, type: 'adoption' },
  { id: 'n2', title: 'Vaccination due for Tuktuki', body: 'Tuktuki is due for a booster on 2 December.', at: '2026-11-26', read: false, type: 'health' },
  { id: 'n3', title: 'Welcome to PetHub', body: 'Post a pet for adoption, browse the store or find a vet near you.', at: '2026-11-20', read: true, type: 'system' },
];

export const SEED_PRODUCTS = [
  { id: 'p1', name: 'Adult Chicken Dry Food 3kg', brand: 'PetNutri', cat: 'Food', price: 2450, old: 2900, rating: 4.7, reviews: 128, stock: 24, desc: 'Complete daily food for adult dogs. High protein, no artificial colour.', g: ['#FFE9C9', '#F3C27C'] },
  { id: 'p2', name: 'Kitten Salmon Wet Food (12 pack)', brand: 'Whiskerly', cat: 'Food', price: 1180, old: 0, rating: 4.6, reviews: 91, stock: 40, desc: 'Soft salmon pate for kittens under one year, grain free.', g: ['#FFE1E6', '#F3A8B4'] },
  { id: 'p3', name: 'Rope Tug Toy', brand: 'PlayPaws', cat: 'Toys', price: 420, old: 520, rating: 4.4, reviews: 64, stock: 55, desc: 'Strong cotton rope for tug and fetch. Machine washable.', g: ['#DCEBE0', '#A9CFB7'] },
  { id: 'p4', name: 'Cat Scratching Post', brand: 'MeowHome', cat: 'Accessories', price: 2990, old: 0, rating: 4.8, reviews: 37, stock: 12, desc: 'Sisal post with a soft perch. Keeps claws off your sofa.', g: ['#E4E2FF', '#B9B4F0'] },
  { id: 'p5', name: 'Tick & Flea Shampoo 500ml', brand: 'VetCare', cat: 'Health', price: 650, old: 750, rating: 4.5, reviews: 210, stock: 60, desc: 'Gentle medicated shampoo for dogs and cats over 3 months.', g: ['#E3F3F7', '#A9D6E2'] },
  { id: 'p6', name: 'Travel Carrier Bag', brand: 'CarryPet', cat: 'Accessories', price: 1890, old: 0, rating: 4.3, reviews: 48, stock: 18, desc: 'Airline friendly carrier with mesh windows and a fleece mat.', g: ['#FFE2D2', '#F7B79C'] },
  { id: 'p7', name: 'Slicker Brush', brand: 'GroomPro', cat: 'Grooming', price: 380, old: 0, rating: 4.6, reviews: 156, stock: 80, desc: 'Removes loose fur without scratching the skin.', g: ['#FFE9C9', '#F3C27C'] },
  { id: 'p8', name: 'Puppy Training Pads (50)', brand: 'PetNutri', cat: 'Accessories', price: 890, old: 1050, rating: 4.2, reviews: 73, stock: 35, desc: 'Super absorbent pads with adhesive corners.', g: ['#DCEBE0', '#A9CFB7'] },
  { id: 'p9', name: 'Catnip Toy Set (3)', brand: 'PlayPaws', cat: 'Toys', price: 320, old: 0, rating: 4.7, reviews: 88, stock: 70, desc: 'Three soft toys filled with organic catnip.', g: ['#FFE1E6', '#F3A8B4'] },
  { id: 'p10', name: 'Grain Free Dog Treats 500g', brand: 'Whiskerly', cat: 'Food', price: 540, old: 620, rating: 4.5, reviews: 102, stock: 44, desc: 'Soft training treats with real duck. No wheat or corn.', g: ['#E4E2FF', '#B9B4F0'] },
  { id: 'p11', name: 'Vet Formula Vitamin Drops', brand: 'VetCare', cat: 'Health', price: 740, old: 0, rating: 4.4, reviews: 39, stock: 26, desc: 'Daily vitamin drops for cats and small dogs.', g: ['#E3F3F7', '#A9D6E2'] },
  { id: 'p12', name: 'Nail Clipper Set', brand: 'GroomPro', cat: 'Grooming', price: 290, old: 360, rating: 4.3, reviews: 57, stock: 66, desc: 'Stainless clippers with a safety guard and file.', g: ['#FFE2D2', '#F7B79C'] },
];

export const VETS = [
  {
    id: 'v1', name: 'Dhaka Pet Hospital', area: 'Dhanmondi', city: 'Dhaka', rating: 4.8, reviews: 312, open: true, hours: '9:00 – 21:00', phone: '+8801711000111', fee: 500, dist: '1.2 km',
    services: ['Vaccination', 'Surgery', 'Dental', 'X-ray', 'Emergency'], spec: ['Surgery', 'Emergency'],
    doctors: [{ n: 'Dr. Farhana Rahman', s: 'Veterinary surgeon', exp: '12 years', fee: 800 }, { n: 'Dr. Imran Hossain', s: 'General practice', exp: '7 years', fee: 500 }],
  },
  {
    id: 'v2', name: 'Paws & Care Clinic', area: 'Banani', city: 'Dhaka', rating: 4.6, reviews: 184, open: true, hours: '10:00 – 20:00', phone: '+8801711000222', fee: 400, dist: '3.4 km',
    services: ['Vaccination', 'Dental', 'Grooming advice', 'Lab tests'], spec: ['Dermatology'],
    doctors: [{ n: 'Dr. Nusrat Jahan', s: 'Dermatology', exp: '9 years', fee: 600 }],
  },
  {
    id: 'v3', name: 'Uttara Animal Hospital', area: 'Uttara', city: 'Dhaka', rating: 4.4, reviews: 96, open: false, hours: '9:00 – 18:00', phone: '+8801711000333', fee: 350, dist: '9.1 km',
    services: ['Vaccination', 'X-ray', 'Lab tests'], spec: ['General'],
    doctors: [{ n: 'Dr. Tanvir Ahmed', s: 'General practice', exp: '5 years', fee: 350 }],
  },
  {
    id: 'v4', name: 'Chittagong Vet Centre', area: 'Agrabad', city: 'Chattogram', rating: 4.7, reviews: 141, open: true, hours: '9:00 – 22:00', phone: '+8801711000444', fee: 450, dist: '—',
    services: ['Vaccination', 'Surgery', 'Emergency', 'Ambulance'], spec: ['Surgery', 'Emergency'],
    doctors: [{ n: 'Dr. Sabrina Chowdhury', s: 'Internal medicine', exp: '11 years', fee: 700 }],
  },
  {
    id: 'v5', name: 'Sylhet Pet Clinic', area: 'Zindabazar', city: 'Sylhet', rating: 4.3, reviews: 58, open: true, hours: '10:00 – 19:00', phone: '+8801711000555', fee: 300, dist: '—',
    services: ['Vaccination', 'Dental'], spec: ['General'],
    doctors: [{ n: 'Dr. Rafiq Uddin', s: 'General practice', exp: '6 years', fee: 300 }],
  },
  {
    id: 'v6', name: 'City Vet Emergency', area: 'Mirpur', city: 'Dhaka', rating: 4.9, reviews: 220, open: true, hours: '24 hours', phone: '+8801711000666', fee: 600, dist: '6.8 km',
    services: ['Emergency', 'Surgery', 'X-ray', 'Ambulance'], spec: ['Emergency'],
    doctors: [{ n: 'Dr. Mehedi Hasan', s: 'Emergency care', exp: '14 years', fee: 900 }],
  },
];

export const SWATCH_GRADS = [
  ['#FFE2D2', '#F7B79C'],
  ['#DCEBE0', '#A9CFB7'],
  ['#FFE9C9', '#F3C27C'],
  ['#E4E2FF', '#B9B4F0'],
  ['#FFE1E6', '#F3A8B4'],
  ['#E3F3F7', '#A9D6E2'],
];
