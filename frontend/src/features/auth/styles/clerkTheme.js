/**
 * RepReaper Dark-Fantasy Clerk Theme Tokens
 * Perfectly harmonizes Clerk auth components with Obsidian Black and Reaper Crimson guidelines.
 */
export const clerkAppearance = {
  layout: {
    socialButtonsPlacement: 'bottom',
    socialButtonsVariant: 'blockButton',
    showOptionalFields: false,
  },
  variables: {
    colorPrimary: '#E63946',
    colorBackground: '#12151F',
    colorInputBackground: '#090A0F',
    colorInputText: '#F8FAFC',
    colorText: '#F8FAFC',
    colorTextSecondary: '#94A3B8',
    colorDanger: '#EF4444',
    borderRadius: '0.625rem',
    fontFamily: "'Inter', sans-serif",
  },
  elements: {
    card: {
      backgroundColor: '#12151F',
      border: '1px solid #23293B',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 25px -5px rgba(230, 57, 70, 0.15)',
      borderRadius: '0.875rem',
    },
    headerTitle: {
      fontFamily: "'Cinzel', serif",
      fontSize: '1.5rem',
      fontWeight: '700',
      letterSpacing: '0.05em',
      color: '#F8FAFC',
    },
    headerSubtitle: {
      color: '#94A3B8',
      fontSize: '0.875rem',
    },
    formButtonPrimary: {
      backgroundColor: '#E63946',
      border: 'none',
      color: '#FFFFFF',
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      fontSize: '0.875rem',
      padding: '0.75rem 1rem',
      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
      '&:hover': {
        backgroundColor: '#D12735',
        boxShadow: '0 0 20px rgba(230, 57, 70, 0.4)',
      },
      '&:active': {
        transform: 'scale(0.98)',
      },
    },
    formFieldInput: {
      backgroundColor: '#090A0F',
      borderColor: '#23293B',
      color: '#F8FAFC',
      fontSize: '0.925rem',
      borderRadius: '0.5rem',
      transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
      '&:focus': {
        borderColor: '#E63946',
        boxShadow: '0 0 0 2px rgba(230, 57, 70, 0.2)',
      },
    },
    formFieldLabel: {
      color: '#94A3B8',
      fontSize: '0.75rem',
      textTransform: 'uppercase',
      letterSpacing: '0.075em',
      fontWeight: '600',
    },
    footerActionLink: {
      color: '#E63946',
      fontWeight: '600',
      transition: 'color 0.2s ease',
      '&:hover': {
        color: '#FFD166',
      },
    },
    dividerLine: {
      backgroundColor: '#23293B',
    },
    dividerText: {
      color: '#64748B',
      fontSize: '0.75rem',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
    },
    socialButtonsBlockButton: {
      backgroundColor: '#090A0F',
      borderColor: '#23293B',
      color: '#F8FAFC',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: '#181D2A',
        borderColor: '#E63946',
      },
    },
    socialButtonsBlockButtonText: {
      color: '#F8FAFC',
      fontWeight: '500',
    },
    identityPreview: {
      backgroundColor: '#090A0F',
      borderColor: '#23293B',
    },
    userButtonPopoverCard: {
      backgroundColor: '#12151F',
      border: '1px solid #23293B',
      boxShadow: '0 20px 40px -5px rgba(0,0,0,0.8)',
    },
  },
};
