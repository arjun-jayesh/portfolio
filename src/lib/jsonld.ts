/**
 * Unified JSON-LD Schema Generator for kinbosoft.com
 * KINBO TECHNOLOGIES PRIVATE LIMITED (Chennai, Tamil Nadu, India)
 * Standardized across all public routes with @graph architecture.
 */

export interface BaseSchemaOptions {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  schemaType?: string; // e.g. "WebPage", "AboutPage", "ContactPage", "Service", "ItemPage"
  customEntities?: Record<string, any>[];
  pathSegments?: string[];
  telephone?: string;
  email?: string;
}

export const KINBO_BASE_ORGANIZATION = {
  "@type": ["Organization", "ProfessionalService"],
  "@id": "https://kinbosoft.com/#organization",
  "name": "KINBO TECHNOLOGIES PRIVATE LIMITED",
  "legalName": "KINBO TECHNOLOGIES PRIVATE LIMITED",
  "alternateName": ["KINBO", "Kinbo Technologies"],
  "url": "https://kinbosoft.com",
  "logo": "https://kinbosoft.com/favicon.png",
  "image": "https://kinbosoft.com/favicon.png",
  "telephone": "+91 90748 11984",
  "email": "contact@kinbosoft.com",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Chennai",
    "addressLocality": "Chennai",
    "addressRegion": "Tamil Nadu",
    "postalCode": "600001",
    "addressCountry": "IN"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 13.0827,
    "longitude": 80.2707
  },
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": [
        "https://schema.org/Monday",
        "https://schema.org/Tuesday",
        "https://schema.org/Wednesday",
        "https://schema.org/Thursday",
        "https://schema.org/Friday",
        "https://schema.org/Saturday"
      ],
      "opens": "09:00",
      "closes": "19:00"
    }
  ],
  "contactPoint": [
    {
      "@type": "ContactPoint",
      "telephone": "+91 90748 11984",
      "email": "contact@kinbosoft.com",
      "contactType": "Engineering Desk",
      "areaServed": "Worldwide",
      "availableLanguage": ["English", "Tamil", "Hindi", "Malayalam"]
    }
  ],
  "sameAs": [
    "https://www.linkedin.com/company/kinbosoft",
    "https://github.com/arjun-jayesh",
    "https://maps.google.com/?cid=kinbosoft"
  ],
  "priceRange": "₹₹₹",
  "currenciesAccepted": "INR, USD",
  "paymentAccepted": "Cash, Credit Card, Bank Transfer, UPI, Razorpay",
  "founder": {
    "@type": "Person",
    "@id": "https://kinbosoft.com/#founder",
    "name": "Arjun Jayesh",
    "jobTitle": "Founder & Systems Architect",
    "url": "https://kinbosoft.com/founder",
    "sameAs": [
      "https://www.linkedin.com/in/arjun-jayesh",
      "https://github.com/arjun-jayesh"
    ]
  }
};

export const KINBO_BASE_WEBSITE = {
  "@type": "WebSite",
  "@id": "https://kinbosoft.com/#website",
  "url": "https://kinbosoft.com",
  "name": "Kinbo Technologies",
  "alternateName": "KINBO",
  "publisher": { "@id": "https://kinbosoft.com/#organization" },
  "potentialAction": {
    "@type": "SearchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": "https://kinbosoft.com/search?q={search_term_string}"
    },
    "query-input": "required name=search_term_string"
  }
};

export function formatBreadcrumbTitle(segment: string): string {
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function generateBreadcrumbList(canonicalUrl: string, pathSegments: string[]) {
  const siteUrl = "https://kinbosoft.com";
  const items = [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": siteUrl
    },
    ...pathSegments.map((segment, index) => ({
      "@type": "ListItem",
      "position": index + 2,
      "name": formatBreadcrumbTitle(segment),
      "item": `${siteUrl}/${pathSegments.slice(0, index + 1).join("/")}`
    }))
  ];

  return {
    "@type": "BreadcrumbList",
    "@id": `${canonicalUrl}#breadcrumb`,
    "itemListElement": items
  };
}

export function buildJsonLdGraph(options: BaseSchemaOptions = {}): Record<string, any> {
  const siteUrl = "https://kinbosoft.com";
  const canonicalUrl = options.canonicalUrl || siteUrl;
  const title = options.title || "Kinbo Technologies | India's Most Direct Software Company";
  const description = options.description || "We don't have a sales team. You talk directly to the engineer from day one. Mobile apps, web platforms, ERPs, and custom AI systems built with lifelong support.";
  const schemaType = options.schemaType || "WebPage";

  // Deep clone base organization to prevent reference mutation
  const organization: Record<string, any> = JSON.parse(JSON.stringify(KINBO_BASE_ORGANIZATION));
  if (options.telephone) {
    organization.telephone = options.telephone;
  }
  if (options.email) {
    organization.email = options.email;
  }

  const webpage: Record<string, any> = {
    "@type": schemaType,
    "@id": `${canonicalUrl}#webpage`,
    "url": canonicalUrl,
    "name": title,
    "description": description,
    "isPartOf": { "@id": `${siteUrl}/#website` },
    "about": { "@id": `${siteUrl}/#organization` }
  };

  const graph: Record<string, any>[] = [
    organization,
    KINBO_BASE_WEBSITE,
    webpage
  ];

  const segments = options.pathSegments || [];
  if (segments.length > 0) {
    const breadcrumb = generateBreadcrumbList(canonicalUrl, segments);
    webpage.breadcrumb = { "@id": `${canonicalUrl}#breadcrumb` };
    graph.push(breadcrumb);
  }

  if (options.customEntities && options.customEntities.length > 0) {
    graph.push(...options.customEntities);
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph
  };
}
