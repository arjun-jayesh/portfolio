import { describe, it, expect } from 'vitest';
import {
  buildJsonLdGraph,
  generateBreadcrumbList,
  KINBO_BASE_ORGANIZATION,
  KINBO_BASE_WEBSITE,
} from '../src/lib/jsonld';

describe('Unified Schema Architecture (JsonLd)', () => {
  it('renders valid Schema.org @context and @graph', () => {
    const result = buildJsonLdGraph({
      title: "Custom Software Development Chennai | Kinbo Technologies",
      description: "Direct to engineer software agency in Chennai.",
      canonicalUrl: "https://kinbosoft.com/services/app-development",
      schemaType: "Service",
      pathSegments: ["services", "app-development"],
    });

    expect(result['@context']).toBe('https://schema.org');
    expect(Array.isArray(result['@graph'])).toBe(true);
    expect(result['@graph'].length).toBeGreaterThanOrEqual(4);
  });

  it('contains compliant Organization and ProfessionalService entity with Chennai HQ details', () => {
    const org = KINBO_BASE_ORGANIZATION;

    // Dual type Organization & ProfessionalService
    expect(org['@type']).toContain('Organization');
    expect(org['@type']).toContain('ProfessionalService');
    expect(org['@id']).toBe('https://kinbosoft.com/#organization');

    // Legal Name and Alternate Names
    expect(org.legalName).toBe('KINBO TECHNOLOGIES PRIVATE LIMITED');
    expect(org.name).toBe('KINBO TECHNOLOGIES PRIVATE LIMITED');
    expect(org.alternateName).toEqual(['KINBO', 'Kinbo Technologies']);

    // Real Physical Address in Chennai, Tamil Nadu
    expect(org.address).toBeDefined();
    expect(org.address['@type']).toBe('PostalAddress');
    expect(org.address.addressLocality).toBe('Chennai');
    expect(org.address.addressRegion).toBe('Tamil Nadu');
    expect(org.address.addressCountry).toBe('IN');
    expect(org.address.postalCode).toBe('600001');

    // Geo Coordinates for Chennai HQ
    expect(org.geo).toBeDefined();
    expect(org.geo['@type']).toBe('GeoCoordinates');
    expect(org.geo.latitude).toBeCloseTo(13.0827, 2);
    expect(org.geo.longitude).toBeCloseTo(80.2707, 2);

    // Operating Hours: Monday to Saturday 09:00 - 19:00 IST
    expect(Array.isArray(org.openingHoursSpecification)).toBe(true);
    const hours = org.openingHoursSpecification[0];
    expect(hours.opens).toBe('09:00');
    expect(hours.closes).toBe('19:00');
    expect(hours.dayOfWeek).toContain('https://schema.org/Monday');
    expect(hours.dayOfWeek).toContain('https://schema.org/Saturday');

    // Contact Point: Engineering Desk
    expect(Array.isArray(org.contactPoint)).toBe(true);
    const contact = org.contactPoint[0];
    expect(contact.contactType).toBe('Engineering Desk');
    expect(contact.telephone).toBe('+91 90748 11984');
    expect(contact.email).toBe('contact@kinbosoft.com');
    expect(contact.availableLanguage).toContain('English');
    expect(contact.availableLanguage).toContain('Tamil');

    // SameAs: LinkedIn, GitHub, Google Business Profile
    expect(Array.isArray(org.sameAs)).toBe(true);
    expect(org.sameAs).toEqual(
      expect.arrayContaining([
        expect.stringContaining('linkedin.com'),
        expect.stringContaining('github.com'),
        expect.stringContaining('maps.google.com'),
      ])
    );

    // Founder entity
    expect(org.founder).toBeDefined();
    expect(org.founder['@type']).toBe('Person');
    expect(org.founder.name).toBe('Arjun Jayesh');
    expect(org.founder.jobTitle).toBe('Founder & Systems Architect');
  });

  it('contains WebSite entity with SearchAction', () => {
    const website = KINBO_BASE_WEBSITE;
    expect(website['@type']).toBe('WebSite');
    expect(website['@id']).toBe('https://kinbosoft.com/#website');
    expect(website.url).toBe('https://kinbosoft.com');
    expect(website.name).toBe('Kinbo Technologies');
    expect(website.publisher['@id']).toBe('https://kinbosoft.com/#organization');
    expect(website.potentialAction['@type']).toBe('SearchAction');
  });

  it('dynamically generates BreadcrumbList from URL segments', () => {
    const breadcrumb = generateBreadcrumbList('https://kinbosoft.com/services/app-development', [
      'services',
      'app-development',
    ]);

    expect(breadcrumb['@type']).toBe('BreadcrumbList');
    expect(breadcrumb.itemListElement.length).toBe(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Services');
    expect(breadcrumb.itemListElement[2].name).toBe('App Development');
    expect(breadcrumb.itemListElement[2].item).toBe(
      'https://kinbosoft.com/services/app-development'
    );
  });

  it('merges custom entities into the @graph array', () => {
    const customService = {
      '@type': 'Service',
      '@id': 'https://kinbosoft.com/services/custom-software#service',
      name: 'Bespoke Software Engineering',
      provider: { '@id': 'https://kinbosoft.com/#organization' },
    };

    const result = buildJsonLdGraph({
      canonicalUrl: 'https://kinbosoft.com/services/custom-software',
      customEntities: [customService],
    });

    const foundService = result['@graph'].find((e: any) => e['@type'] === 'Service');
    expect(foundService).toBeDefined();
    expect(foundService?.name).toBe('Bespoke Software Engineering');
  });

  it('guarantees zero em dashes in generated schema', () => {
    const result = buildJsonLdGraph({
      title: "Test Page",
      description: "Sample test description",
      canonicalUrl: "https://kinbosoft.com/test",
    });

    const jsonString = JSON.stringify(result);
    expect(jsonString).not.toContain('—');
    expect(jsonString).not.toContain('&mdash;');
  });
});
