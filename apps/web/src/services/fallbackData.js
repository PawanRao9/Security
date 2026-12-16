// Fallback baseline catalog for offline/static preview resilience
export const FALLBACK_PUBLIC_CONFIG = {
  companyName: 'SAFETRUE Security & Consultancy Pvt. Ltd.',
  shortName: 'SAFETRUE',
  tagline: 'Your Trust, Our Responsibility.',
  phones: ['9205535973', '8260543220'],
  whatsappNumber: '919205535973',
  address: {
    line1: 'Charampa',
    city: 'Bhadrak',
    state: 'Odisha',
    postalCode: '756101',
    country: 'India',
    full: 'Charampa, Bhadrak, Odisha, 756101, India',
    coordinates: { lat: 21.0695, lng: 86.4956 },
  },
  email: null,
  officeHours: null,
  registrations: [],
  socialLinks: {},
  verifiedStats: [],
  testimonials: [],
  teamMembers: [],
  maintenanceMode: false,
};

export const FALLBACK_SERVICES = [
  {
    slug: 'security-guard-services',
    category: 'Physical Security',
    title: 'Security Guard Services',
    shortDescription:
      'Uniformed, disciplined, and background-verified security guards for round-the-clock access control, patrolling, and asset protection.',
    description:
      'Our Security Guard Services deliver trained static guards, shift supervisors, gatekeepers, and mobile patrol teams equipped with clear post orders and disciplined escalation protocols.',
    image: '/images/service-guard.svg',
    features: [
      '24/7 rotational shift deployment & gate access management',
      'Visitor, vehicle, and material movement register discipline',
      'Uniformed corporate-grade & industrial security personnel',
      'Emergency response readiness & incident log reporting',
      'Regular supervisory checks and attendance verification',
    ],
    benefits: [
      'Visible deterrence against unauthorized entry and theft',
      'Calm, courteous reception and visitor guidance',
      'Reduced operational risk across day and night shifts',
      'Accountable escalation during medical or safety incidents',
    ],
    industriesServed: ['Corporate Offices', 'Hospitals', 'Schools', 'Colleges', 'Industries', 'Hotels', 'Residential Societies', 'Commercial Complexes', 'Events'],
  },
  {
    slug: 'cctv-installation-surveillance',
    category: 'Electronic Surveillance',
    title: 'CCTV Installation and Surveillance',
    shortDescription:
      'End-to-end HD & IP CCTV system design, installation, NVR configuration, blind-spot audits, and proactive maintenance.',
    description:
      'SAFETRUE engineers end-to-end electronic surveillance networks built for clarity, uptime, and evidence integrity.',
    image: '/images/service-cctv.svg',
    features: [
      'Site survey & blind-spot mapping before cabling',
      'HD, IP, PTZ, and low-light/night-vision camera installation',
      'Centralized NVR/DVR storage & backup power planning',
      'Authorized mobile and control-room remote viewing setup',
      'Preventive maintenance and health-check contracts',
    ],
    benefits: [
      'Continuous visual coverage across wide perimeters',
      'Clear incident audit trails for compliance and investigations',
      'Lower blind-spot exposure at gates, warehouses, and lobbies',
      'Seamless pairing with on-site security guard patrols',
    ],
    industriesServed: ['Schools', 'Colleges', 'Hospitals', 'Corporate Offices', 'Industries', 'Hotels', 'Residential Societies', 'Commercial Complexes', 'Public Places'],
  },
  {
    slug: 'manpower-supply',
    category: 'Workforce Solutions',
    title: 'Skilled and Unskilled Manpower Supply',
    shortDescription:
      'Verified, reliable workforce staffing for facility support, industrial helpers, office attendants, technicians, and operational teams.',
    description:
      'SAFETRUE provides screened skilled and unskilled manpower matched to your shift schedule and workplace standards.',
    image: '/images/service-manpower.svg',
    features: [
      'Structured screening and identity verification prior to placement',
      'Skilled technical assistants and semi-skilled/unskilled helpers',
      'Flexible single-shift, multi-shift, and seasonal staffing',
      'Replacement continuity to minimize operational downtime',
      'Dedicated coordination point for attendance and grievances',
    ],
    benefits: [
      'Faster workforce mobilization without recruitment overhead',
      'Consistent workplace discipline and safety compliance',
      'Scalable staffing as facility demand grows',
      'Single trusted partner for security and support manpower',
    ],
    industriesServed: ['Industries', 'Hospitals', 'Hotels', 'Corporate Offices', 'Commercial Complexes', 'Colleges', 'Public Places'],
  },
  {
    slug: 'dog-squad-services',
    category: 'K9 Operations',
    title: 'Dog Squad Services',
    shortDescription:
      'Trained K9 detection and patrol dog units with certified handlers for high-security campuses, industrial perimeters, and public events.',
    description:
      'Our Dog Squad (K9) Services provide heightened deterrence, perimeter sweeping, and specialized detection support.',
    image: '/images/service-k9.svg',
    features: [
      'Trained patrol and detection canines paired with dedicated handlers',
      'Perimeter sweeps for large industrial, institutional, and event venues',
      'Crowd-line deterrence and entry-point screening support',
      'Structured canine care, conditioning, and handler discipline',
      'Coordinated integration with ground security teams',
    ],
    benefits: [
      'High psychological deterrence against intrusion and smuggling',
      'Rapid sweeping of large yards, parking zones, and event grounds',
      'Enhanced confidence for organizers of public and corporate gatherings',
      'Reliable support in low-visibility or sprawling perimeters',
    ],
    industriesServed: ['Industries', 'Events', 'Public Places', 'Commercial Complexes', 'Hotels'],
  },
  {
    slug: 'advanced-security-solutions',
    category: 'Security Technology & Consultancy',
    title: 'Advanced Security Solutions',
    shortDescription:
      'Integrated biometric access control, RFID barriers, visitor management, perimeter intrusion systems, and risk consultancy.',
    description:
      'Our Advanced Security Solutions unify electronic access control, automated boom barriers, biometric attendance, and strategic security consultancy.',
    image: '/images/service-advanced.svg',
    features: [
      'Biometric, RFID card, and turnstile access control integration',
      'Automated vehicle boom barriers & ANPR readiness',
      'Perimeter intrusion detection & alarm response workflows',
      'Enterprise security audits, SOP drafting, and risk consultancy',
      'Command-desk integration combining physical and digital security',
    ],
    benefits: [
      'Granular zone-based access control for sensitive areas',
      'Digitized entry logs and audit-ready security reporting',
      'Modernized protection suited to smart campuses and offices',
      'Unified vendor accountability from design to maintenance',
    ],
    industriesServed: ['Corporate Offices', 'Hospitals', 'Industries', 'Colleges', 'Commercial Complexes', 'Residential Societies'],
  },
];

export const FALLBACK_INDUSTRIES = [
  { slug: 'schools', name: 'Schools', summary: 'Child-safe campus access control, bus-bay supervision, visitor verification, and perimeter CCTV monitoring.', recommendedServices: ['security-guard-services', 'cctv-installation-surveillance'], icon: 'GraduationCap' },
  { slug: 'colleges', name: 'Colleges', summary: 'Hostel and academic block security, ID card/biometric entry gates, and crowd coordination during campus events.', recommendedServices: ['security-guard-services', 'cctv-installation-surveillance', 'advanced-security-solutions'], icon: 'BookOpen' },
  { slug: 'hospitals', name: 'Hospitals', summary: '24/7 emergency-ward crowd management, patient-visitor flow discipline, pharmacy protection, and support manpower.', recommendedServices: ['security-guard-services', 'manpower-supply', 'cctv-installation-surveillance'], icon: 'HeartPulse' },
  { slug: 'corporate-offices', name: 'Corporate Offices', summary: 'Executive front-desk reception guarding, RFID turnstiles, server-room access control, and surveillance.', recommendedServices: ['security-guard-services', 'advanced-security-solutions', 'cctv-installation-surveillance'], icon: 'Building2' },
  { slug: 'industries', name: 'Industries', summary: 'Factory gate material-movement audits, shift manpower supply, perimeter CCTV, and K9 night patrols.', recommendedServices: ['security-guard-services', 'manpower-supply', 'dog-squad-services'], icon: 'Factory' },
  { slug: 'hotels', name: 'Hotels', summary: 'Discreet hospitality security, valet/parking coordination, baggage screening, and guest-floor surveillance.', recommendedServices: ['security-guard-services', 'cctv-installation-surveillance', 'manpower-supply'], icon: 'Hotel' },
  { slug: 'residential-societies', name: 'Residential Societies', summary: 'Gated entry logging, night patrolling, intercom/boom-barrier integration, and common-area CCTV monitoring.', recommendedServices: ['security-guard-services', 'cctv-installation-surveillance', 'advanced-security-solutions'], icon: 'Home' },
  { slug: 'commercial-complexes', name: 'Commercial Complexes', summary: 'Multi-tenant lobby security, parking management, loading-bay checks, and integrated camera networks.', recommendedServices: ['security-guard-services', 'cctv-installation-surveillance', 'advanced-security-solutions'], icon: 'Store' },
  { slug: 'public-places', name: 'Public Places', summary: 'High-footfall crowd guidance, perimeter surveillance, rapid incident escalation, and K9 detection sweeps.', recommendedServices: ['security-guard-services', 'dog-squad-services', 'cctv-installation-surveillance'], icon: 'Landmark' },
  { slug: 'events', name: 'Events', summary: 'Short-term event bouncers, VIP escorting, baggage/entry screening, K9 perimeter checks, and crowd control.', recommendedServices: ['security-guard-services', 'dog-squad-services', 'manpower-supply'], icon: 'CalendarCheck' },
];

export const FALLBACK_FAQS = [
  { order: 1, category: 'General', question: 'What geographic areas does SAFETRUE Security & Consultancy Pvt. Ltd. serve?', answer: 'Headquartered in Charampa, Bhadrak, Odisha (756101), SAFETRUE deploys security personnel, CCTV surveillance installations, manpower teams, and K9 units across Bhadrak, surrounding districts in Odisha, and institutional sites based on project scope.' },
  { order: 2, category: 'Security Personnel', question: 'How are SAFETRUE security guards screened before deployment?', answer: 'Every guard and manpower candidate undergoes structured identity verification, address verification, reference screening, and induction briefing on post orders, uniform standards, and emergency escalation before site assignment.' },
  { order: 3, category: 'CCTV & Technology', question: 'Do you handle both new CCTV installations and upgrades of existing systems?', answer: 'Yes. Our technical team conducts a full site survey to map blind spots, designs new HD/IP CCTV architectures, or upgrades legacy cameras, NVR storage, and remote viewing setups with ongoing maintenance options.' },
  { order: 4, category: 'Quotations & Onboarding', question: 'How quickly can I receive a customized quotation for my site?', answer: 'Submit the Request a Quote form or call 9205535973 / 8260543220. Our consultancy team schedules a site or requirement review and prepares a tailored deployment proposal.' },
  { order: 5, category: 'Manpower Supply', question: 'Can SAFETRUE supply both skilled and unskilled manpower alongside security guards?', answer: 'Yes. Many hospitals, industrial units, colleges, and commercial complexes engage SAFETRUE as a unified partner for both security personnel and verified facility support or technical manpower.' },
  { order: 6, category: 'Dog Squad', question: 'When are Dog Squad (K9) services recommended?', answer: 'K9 units are ideal for large industrial perimeters, warehouse yards, high-profile public events, and sensitive facilities where heightened deterrence and rapid perimeter sweeping are required.' },
];

export const FALLBACK_JOBS = [
  { code: 'ST-SEC-01', title: 'Security Guard (Day / Night Shift)', department: 'Physical Security Operations', location: 'Bhadrak & Nearby Odisha Sites', employmentType: 'Full-Time', experience: '0–5 Years', summary: 'Perform gate access verification, visitor/vehicle logging, perimeter patrolling, and incident reporting.', requirements: ['Physically fit with disciplined demeanor and clear communication', 'Valid government identity & address proof', 'Willingness to work rotational shifts'] },
  { code: 'ST-SUP-02', title: 'Field Security Supervisor', department: 'Field Operations', location: 'Charampa, Bhadrak, Odisha', employmentType: 'Full-Time', experience: '2+ Years', summary: 'Conduct multi-site shift inspections, attendance audits, guard briefings, and client coordination.', requirements: ['Prior supervisory experience in security or disciplined services', 'Two-wheeler license preferred for site audits', 'Strong reporting and team leadership skills'] },
  { code: 'ST-CCTV-03', title: 'CCTV & Access Control Technician', department: 'Electronic Security Systems', location: 'Bhadrak & Odisha Region', employmentType: 'Full-Time', experience: '1–4 Years', summary: 'Install, configure, and troubleshoot IP/HD CCTV cameras, NVR/DVR units, biometric devices, and cabling.', requirements: ['Hands-on knowledge of IP/HD cameras, PoE switches, and NVR configuration', 'Basic networking and structured cabling proficiency', 'ITI / Diploma or equivalent practical experience'] },
  { code: 'ST-MP-04', title: 'Skilled & Unskilled Facility Manpower', department: 'Manpower Supply Division', location: 'Bhadrak & Industrial Corridors', employmentType: 'Full-Time / Contract', experience: '0–3 Years', summary: 'Support commercial, hospital, educational, and industrial clients in facility operations and logistics.', requirements: ['Valid KYC documents and willingness for background verification', 'Commitment to workplace safety and punctuality'] },
];
