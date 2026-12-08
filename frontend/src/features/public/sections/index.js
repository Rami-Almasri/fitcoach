import HeroSection from './HeroSection'
import { CtaSection, FeaturesSection, GallerySection, ImageSection, StatsSection, TextSection, VideoSection } from './BasicSections'
import { CoachesSection, PricingSection, ProgramsSection } from './CommerceSections'
import { ContactSection, FaqSection, TestimonialsSection } from './SocialSections'

/**
 * CMS section type → renderer. Each renderer gets `{ data, section, index, tone }`.
 * Unknown types are skipped by the page renderer.
 */
export const sectionRenderers = {
  hero: HeroSection,
  text: TextSection,
  image: ImageSection,
  video: VideoSection,
  cta: CtaSection,
  features: FeaturesSection,
  pricing: PricingSection,
  testimonials: TestimonialsSection,
  coaches: CoachesSection,
  faq: FaqSection,
  gallery: GallerySection,
  stats: StatsSection,
  programs: ProgramsSection,
  contact: ContactSection,
}

/** Section types that paint their own background (excluded from the default/sunken alternation). */
export const SELF_TONED = new Set(['hero', 'cta'])
