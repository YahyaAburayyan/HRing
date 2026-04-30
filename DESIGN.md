---
name: HRing Core
colors:
  surface: '#fcf8fa'
  surface-dim: '#dcd9db'
  surface-bright: '#fcf8fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f5'
  surface-container: '#f0edef'
  surface-container-high: '#eae7e9'
  surface-container-highest: '#e4e2e4'
  on-surface: '#1b1b1d'
  on-surface-variant: '#45464d'
  inverse-surface: '#303032'
  inverse-on-surface: '#f3f0f2'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#4b41e1'
  on-secondary: '#ffffff'
  secondary-container: '#645efb'
  on-secondary-container: '#fffbff'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#271901'
  on-tertiary-container: '#98805d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#e2dfff'
  secondary-fixed-dim: '#c3c0ff'
  on-secondary-fixed: '#0f0069'
  on-secondary-fixed-variant: '#3323cc'
  tertiary-fixed: '#fcdeb5'
  tertiary-fixed-dim: '#dec29a'
  on-tertiary-fixed: '#271901'
  on-tertiary-fixed-variant: '#574425'
  background: '#fcf8fa'
  on-background: '#1b1b1d'
  surface-variant: '#e4e2e4'
typography:
  h1:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.02em
  h2:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  h3:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: 0em
  body-base:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.02em
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 0.25rem
  sm: 0.5rem
  md: 1rem
  lg: 1.5rem
  xl: 2.5rem
  container-max: 1440px
  gutter: 24px
---

## Brand & Style
The design system is rooted in the "High-Utility Minimalist" movement, specifically blending the structural clarity of project management tools with the professional rigor of enterprise HR platforms. It prioritizes information density without sacrificing legibility, fostering a sense of organized calm.

The personality is authoritative yet accessible. By utilizing expansive whitespace and a restrained color palette, the UI directs focus toward candidate data and workflow progression. The aesthetic is "Notion meets Greenhouse"—utilitarian, precise, and devoid of unnecessary decoration, ensuring that the software feels like a reliable tool rather than a complex distraction.

## Colors
This design system employs a sophisticated, low-vibrancy palette to ensure long-term usability in data-heavy environments.

- **Core Tones:** The deep slate primary color is used for high-level navigation and primary headings to establish authority. The indigo accent is reserved for primary actions and interactive states.
- **Surface Strategy:** We use a "Paper on Slate" approach. The off-white background (#F8FAFC) acts as a canvas, while pure white (#FFFFFF) is used for cards and content containers to create subtle but clear depth.
- **Semantic Logic:** Status colors are saturated enough to be scannable but are frequently used in muted, low-opacity backgrounds (tints) for badges to prevent visual fatigue.

## Typography
Inter is the engine of this design system. It is selected for its exceptional tall x-height and tabular numbers, which are critical for HR dashboards and candidate tracking.

The hierarchy is strictly enforced. Headings use tighter letter-spacing and heavier weights to anchor sections. Body text maintains a generous line height (1.5x) to ensure resumes and interview notes remain highly readable. Labels and metadata utilize `body-sm` or `label-caps` to distinguish auxiliary information from primary content.

## Layout & Spacing
The design system utilizes a **fixed-fluid hybrid grid**. Main application containers are capped at 1440px to prevent line lengths from becoming unreadable on ultra-wide monitors, while dashboard widgets reflow within a 12-column system.

Spacing follows a strict 4px linear scale. We prioritize "breathable utility"—using large `xl` margins between major sections to reduce cognitive load, while using tight `sm` spacing within component groups (like an avatar next to a name) to show association.

## Elevation & Depth
Depth in this design system is achieved through **Tonal Layering** and **Ambient Shadows**.

1.  **Level 0 (Background):** The #F8FAFC surface. No shadow.
2.  **Level 1 (Cards/Inputs):** Pure white surface with a 1px border (#E2E8F0). On hover, apply a very soft, diffused shadow: `0 4px 6px -1px rgb(0 0 0 / 0.1)`.
3.  **Level 2 (Dropdowns/Modals):** High-contrast white surfaces with a more pronounced ambient shadow to suggest physical lift: `0 10px 15px -3px rgb(0 0 0 / 0.1)`.

Avoid heavy blurs or saturated shadows. The goal is to make elements feel "tucked in" rather than floating high above the interface.

## Shapes
We adopt a "Soft Professional" geometry. The base radius is 0.25rem (4px). This subtle rounding retains a sense of precision and "software-as-a-tool" while removing the harshness of sharp corners.

Buttons and form inputs follow the base radius. Large containers like cards or modals may scale up to `rounded-lg` (8px) to soften the overall layout. Interactive elements should never be fully circular (pill-shaped) unless they are status badges or avatars, maintaining a consistent architectural feel.

## Components
-   **Buttons:** Primary buttons use the Indigo (#4F46E5) fill with white text. Secondary buttons use a white fill with a 1px border and Slate text. Focus states must feature a 2px offset ring in the accent color.
-   **Status Badges:** Use a "Tint & Tone" approach. For example, an `ACTIVE` badge uses a 10% opacity Emerald background with a 100% opacity Emerald text. This ensures the status is visible without being visually loud.
-   **Inputs:** Form fields feature a 1px border (#E2E8F0) and a subtle inner shadow to suggest a "sunken" interactive area. On focus, the border transitions to Indigo with a soft glow.
-   **Candidate Cards:** These are the primary data units. They should feature a bold header (Candidate Name), a secondary row for the current stage, and a footer for metadata (Last Activity).
-   **Icons:** Use Lucide icons with a 2px stroke width. Icons should always be accompanied by text labels in primary navigation to ensure maximum accessibility.
-   **Data Tables:** Clean, borderless rows with 1px horizontal dividers. Use "Stripe on Hover" rather than alternating row colors to keep the interface clean.