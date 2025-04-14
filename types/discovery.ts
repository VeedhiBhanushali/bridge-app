export interface DiscoveryItem {
  id: string;
  name: string;
  description: string;
  address?: string;
  mapLink: string;
  imageUrl?: string;
  rating?: number;
  distance?: string;
}

export interface DiscoverySection {
  id: string;
  title: string;
  icon: string; // Ionicons name
  items: DiscoveryItem[];
}

// Initial static data
export const DISCOVERY_SECTIONS: DiscoverySection[] = [
  {
    id: 'sim-cards',
    title: 'SIM Cards',
    icon: 'phone-portrait-outline',
    items: [
      {
        id: 'tmobile',
        name: 'T-Mobile',
        description: 'Prepaid plans starting at $15/month. Student discounts available.',
        address: '789 Market St, San Francisco, CA 94103',
        mapLink: 'https://goo.gl/maps/example1',
        imageUrl: 'https://example.com/tmobile.jpg',
        rating: 4.2,
        distance: '0.5 mi'
      },
      {
        id: 'att',
        name: 'AT&T',
        description: 'International student plans with unlimited data.',
        address: '456 Powell St, San Francisco, CA 94102',
        mapLink: 'https://goo.gl/maps/example2',
        imageUrl: 'https://example.com/att.jpg',
        rating: 4.0,
        distance: '0.8 mi'
      },
      {
        id: 'verizon',
        name: 'Verizon',
        description: 'No contract required. Instant activation.',
        address: '123 Union Square, San Francisco, CA 94108',
        mapLink: 'https://goo.gl/maps/example3',
        imageUrl: 'https://example.com/verizon.jpg',
        rating: 4.1,
        distance: '1.2 mi'
      }
    ]
  },
  {
    id: 'groceries',
    title: 'Groceries',
    icon: 'cart-outline',
    items: [
      {
        id: 'trader-joes',
        name: "Trader Joe's",
        description: 'Affordable grocery store with international food section.',
        address: '555 9th St, San Francisco, CA 94103',
        mapLink: 'https://goo.gl/maps/example4',
        rating: 4.5,
        distance: '0.3 mi'
      },
      {
        id: 'whole-foods',
        name: 'Whole Foods Market',
        description: 'Premium grocery store with organic options.',
        address: '399 4th St, San Francisco, CA 94107',
        mapLink: 'https://goo.gl/maps/example5',
        rating: 4.3,
        distance: '0.7 mi'
      },
      {
        id: 'safeway',
        name: 'Safeway',
        description: '24-hour supermarket with student discounts.',
        address: '298 King St, San Francisco, CA 94107',
        mapLink: 'https://goo.gl/maps/example6',
        rating: 4.0,
        distance: '1.0 mi'
      }
    ]
  },
  {
    id: 'banks',
    title: 'Banks',
    icon: 'card-outline',
    items: [
      {
        id: 'chase',
        name: 'Chase Bank',
        description: 'Student checking with no monthly fee. International wire transfers.',
        address: '101 Market St, San Francisco, CA 94105',
        mapLink: 'https://goo.gl/maps/example7',
        rating: 4.4,
        distance: '0.4 mi'
      },
      {
        id: 'bofa',
        name: 'Bank of America',
        description: 'International student accounts. No SSN required.',
        address: '788 Market St, San Francisco, CA 94102',
        mapLink: 'https://goo.gl/maps/example8',
        rating: 4.2,
        distance: '0.6 mi'
      },
      {
        id: 'wells-fargo',
        name: 'Wells Fargo',
        description: 'International services and currency exchange.',
        address: '464 California St, San Francisco, CA 94104',
        mapLink: 'https://goo.gl/maps/example9',
        rating: 4.1,
        distance: '0.9 mi'
      }
    ]
  },
  {
    id: 'housing',
    title: 'Housing',
    icon: 'home-outline',
    items: [
      {
        id: 'student-housing',
        name: 'University Housing Office',
        description: 'On-campus housing options and roommate matching.',
        address: 'Student Center, San Francisco, CA 94132',
        mapLink: 'https://goo.gl/maps/example10',
        rating: 4.3,
        distance: '0.2 mi'
      },
      {
        id: 'off-campus',
        name: 'Off-Campus Housing Services',
        description: 'Verified listings for international students.',
        address: '123 Campus Way, San Francisco, CA 94132',
        mapLink: 'https://goo.gl/maps/example11',
        rating: 4.0,
        distance: '0.3 mi'
      },
      {
        id: 'student-apts',
        name: 'International Student Apartments',
        description: 'Furnished apartments with flexible leases.',
        address: '789 College Ave, San Francisco, CA 94132',
        mapLink: 'https://goo.gl/maps/example12',
        rating: 4.2,
        distance: '0.5 mi'
      }
    ]
  }
]; 