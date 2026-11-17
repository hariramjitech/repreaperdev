/**
 * RepReaper Brand Design System — Clerk Authentication Theme Tokens
 * Fully aligned with RepReaper Brand Guidelines v1.0 (November 2026)
 *
 * Approved Tokens:
 * - Obsidian Black: #0B0B0B (Canvas, background, inputs)
 * - Steel Gray:     #1F1F1F (Cards, panels, elevated surfaces)
 * - Core White:     #FFFFFF (Text, high-contrast actions)
 * - Reaper Red:     #E10600 (Primary accent, CTA, selected states)
 * - Text Muted:     #A3A3A3 (Secondary text, WCAG 2.2 AA compliant)
 * - Border Subtle:  #2E2E2E (Dividers, card/input borders)
 * - Border Strong:  #424242 (Focus & hover borders)
 *
 * Typography:
 * - Display / H1:   'Orbitron', sans-serif (Bold 700)
 * - Interface / UI: 'Inter', sans-serif (Regular 400, Medium 500, Semi Bold 600, Bold 700)
 */

export const clerkAppearance = {
  layout: {
    socialButtonsPlacement: 'bottom',
    socialButtonsVariant: 'blockButton',
    showOptionalFields: false,
  },
  variables: {
    colorPrimary: '#E10600',
    colorBackground: '#1F1F1F',
    colorInputBackground: '#0B0B0B',
    colorInputText: '#FFFFFF',
    colorText: '#FFFFFF',
    colorTextSecondary: '#A3A3A3',
    colorTextOnPrimaryBackground: '#FFFFFF',
    colorDanger: '#E10600',
    colorNeutral: '#FFFFFF',
    borderRadius: '0.5rem',
    fontFamily: "'Inter', sans-serif",
    fontSize: '0.9375rem',
  },
  elements: {
    rootBox: {
      width: '100%',
    },
    card: {
      backgroundColor: '#1F1F1F',
      border: '1px solid #2E2E2E',
      borderRadius: '0.75rem',
      boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.85)',
      padding: '1.5rem',
      maxWidth: '100%',
      width: '100%',
    },
    headerTitle: {
      fontFamily: "'Orbitron', sans-serif",
      fontSize: '1.25rem',
      fontWeight: '700',
      letterSpacing: '0.02em',
      color: '#FFFFFF',
    },
    headerSubtitle: {
      fontFamily: "'Inter', sans-serif",
      color: '#A3A3A3',
      fontSize: '0.875rem',
      fontWeight: '400',
    },
    formButtonPrimary: {
      backgroundColor: '#E10600',
      border: '1px solid transparent',
      color: '#FFFFFF',
      fontFamily: "'Inter', sans-serif",
      fontWeight: '600',
      textTransform: 'none',
      letterSpacing: '0.02em',
      fontSize: '0.9375rem',
      padding: '0.75rem 1rem',
      minHeight: '44px',
      borderRadius: '0.375rem',
      transition: 'all 0.15s ease',
      '&:hover': {
        backgroundColor: '#C40500',
        borderColor: '#C40500',
      },
      '&:active': {
        backgroundColor: '#A80400',
        transform: 'scale(0.99)',
      },
      '&:focus-visible': {
        outline: '2px solid #FFFFFF',
        outlineOffset: '2px',
      },
    },
    formFieldInput: {
      backgroundColor: '#0B0B0B',
      borderColor: '#2E2E2E',
      color: '#FFFFFF',
      fontFamily: "'Inter', sans-serif",
      fontSize: '0.9375rem',
      borderRadius: '0.375rem',
      minHeight: '44px',
      padding: '0.625rem 0.875rem',
      transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
      '&:focus': {
        borderColor: '#E10600',
        boxShadow: '0 0 0 2px rgba(225, 6, 0, 0.25)',
        outline: 'none',
      },
      '&::placeholder': {
        color: '#6B6B6B',
      },
    },
    formFieldLabel: {
      color: '#FFFFFF',
      fontFamily: "'Inter', sans-serif",
      fontSize: '0.8125rem',
      fontWeight: '600',
      letterSpacing: '0.02em',
      marginBottom: '0.375rem',
    },
    formFieldInputShowPasswordButton: {
      color: '#A3A3A3',
      '&:hover': {
        color: '#FFFFFF',
      },
    },
    footerActionLink: {
      color: '#FFFFFF',
      fontWeight: '600',
      textDecoration: 'underline',
      textUnderlineOffset: '3px',
      transition: 'color 0.15s ease',
      '&:hover': {
        color: '#E10600',
      },
    },
    footerActionText: {
      color: '#A3A3A3',
      fontFamily: "'Inter', sans-serif",
      fontSize: '0.875rem',
    },
    dividerRow: {
      margin: '1.25rem 0',
    },
    dividerLine: {
      backgroundColor: '#2E2E2E',
      height: '1px',
    },
    dividerText: {
      color: '#A3A3A3',
      fontSize: '0.75rem',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      fontFamily: "'Inter', sans-serif",
    },
    socialButtonsBlockButton: {
      backgroundColor: '#0B0B0B',
      borderColor: '#2E2E2E',
      color: '#FFFFFF',
      minHeight: '44px',
      borderRadius: '0.375rem',
      transition: 'all 0.15s ease',
      '&:hover': {
        backgroundColor: '#171717',
        borderColor: '#424242',
      },
      '&:focus': {
        outline: 'none',
        borderColor: '#E10600',
        boxShadow: '0 0 0 2px rgba(225, 6, 0, 0.3)',
      },
    },
    socialButtonsBlockButtonText: {
      color: '#FFFFFF',
      fontWeight: '500',
      fontSize: '0.875rem',
      fontFamily: "'Inter', sans-serif",
    },
    identityPreview: {
      backgroundColor: '#0B0B0B',
      borderColor: '#2E2E2E',
      borderRadius: '0.375rem',
    },
    identityPreviewText: {
      color: '#FFFFFF',
      fontFamily: "'Inter', sans-serif",
    },
    identityPreviewEditButton: {
      color: '#A3A3A3',
      '&:hover': {
        color: '#FFFFFF',
      },
    },
    formFieldErrorText: {
      color: '#FF6B6B',
      fontSize: '0.8125rem',
      fontFamily: "'Inter', sans-serif",
      marginTop: '0.25rem',
    },
    alert: {
      backgroundColor: '#141414',
      border: '1px solid #E10600',
      borderRadius: '0.375rem',
      color: '#FFFFFF',
    },
    alertText: {
      color: '#FFFFFF',
      fontSize: '0.8125rem',
      fontFamily: "'Inter', sans-serif",
    },
    alertIcon: {
      color: '#E10600',
    },
    userButtonPopoverCard: {
      backgroundColor: '#1F1F1F',
      border: '1px solid #2E2E2E',
      boxShadow: '0 20px 40px -5px rgba(0, 0, 0, 0.85)',
      borderRadius: '0.5rem',
    },
  },
};

export default clerkAppearance;
