# SAFETRUE Centralized Design System

## Brand Palette
| Token | Hex | Usage |
| :--- | :--- | :--- |
| Primary Navy | `#071C42` | Headers, hero surfaces, primary buttons, footer, table headers |
| Secondary Blue | `#123D78` | Secondary actions, gradients, active accents |
| Accent Yellow | `#F5C928` | Primary conversion CTAs, badges, highlights |
| Background | `#F7FAFF` | Application canvas background |
| White | `#FFFFFF` | Cards, modals, forms, elevated surfaces |
| Accent Teal | `#19A7A0` | Verification checks, WhatsApp FAB, status highlights |

## Typography & Multilingual Fonts
- **Display**: `Plus Jakarta Sans`, `Noto Sans`, `Noto Sans Oriya`, `Noto Sans Devanagari`
- **Body**: `Inter`, `Noto Sans`, `Noto Sans Oriya`, `Noto Sans Devanagari`
- Full Unicode support for English (`en`), Odia (`or` / `ଓଡ଼ିଆ`), and Hindi (`hi` / `हिन्दी`).

## Reusable Component Library (`@safetrue/ui`)
All components live in `packages/ui/src/components/`:
- **Navigation**: `Navbar`, `MobileNavigation`, `Footer`, `Breadcrumbs`, `LanguageSelector`, `NotificationBell`
- **Actions & Display**: `Button`, `Card`, `ServiceCard`, `SearchBar`, `Filters`, `Pagination`, `Table`, `Tabs`, `Dropdown`
- **Overlays & Feedback**: `Modal`, `Drawer`, `ConfirmDialog`, `ToastContainer` (`useToastStore`), `Skeleton`, `SkeletonCard`, `EmptyState`, `ErrorState`, `ErrorBoundary`
- **Utilities**: `WhatsAppButton`, `BackToTopButton`
