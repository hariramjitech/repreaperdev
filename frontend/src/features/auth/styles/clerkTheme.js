/**
 * RepReaper Brand Design System — Clerk Authentication Theme Tokens
 * Aligned with RepReaper Brand Guidelines (Obsidian #0B0B0B, Steel #1F1F1F, Reaper Red #E10600)
 * Optimized for compact, zero-scroll presentation
 */

export const clerkAppearance = {
  layout: {
    socialButtonsPlacement: 'bottom',
    socialButtonsVariant: 'blockButton',
    showOptionalFields: false,
  },
  variables: {
    colorPrimary: '#E10600',
    colorBackground: '#121212',
    colorInputBackground: '#0B0B0B',
    colorInputText: '#FFFFFF',
    colorText: '#FFFFFF',
    colorTextSecondary: '#A3A3A3',
    colorTextOnPrimaryBackground: '#FFFFFF',
    colorDanger: '#E10600',
    colorNeutral: '#FFFFFF',
    borderRadius: '0.5rem',
    fontFamily: "'Inter', sans-serif",
    fontSize: '0.875rem',
  },
  elements: {
    rootBox: {
      width: '100%',
      maxWidth: '100%',
    },
    cardBox: {
      width: '100%',
      maxWidth: '100%',
      boxShadow: 'none',
    },
    card: {
      backgroundColor: 'transparent',
      border: 'none',
      borderRadius: '0',
      boxShadow: 'none',
      padding: '0',
      margin: '0',
      maxWidth: '100%',
      width: '100%',
    },
    header: {
      marginBottom: '0.75rem',
    },
    headerTitle: {
      fontFamily: "'Orbitron', sans-serif",
      fontSize: '1.125rem',
      fontWeight: '700',
      letterSpacing: '0.04em',
      color: '#FFFFFF',
      textTransform: 'uppercase',
      textAlign: 'center',
    },
    headerSubtitle: {
      fontFamily: "'Inter', sans-serif",
      color: '#A3A3A3',
      fontSize: '0.8125rem',
      fontWeight: '400',
      textAlign: 'center',
      marginTop: '0.2rem',
    },
    formButtonPrimary: {
      backgroundColor: '#E10600',
      border: '1px solid transparent',
      color: '#FFFFFF',
      fontFamily: "'Inter', sans-serif",
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      fontSize: '0.8125rem',
      padding: '0.625rem 1rem',
      minHeight: '42px',
      borderRadius: '0.5rem',
      boxShadow: '0 0 16px rgba(225, 6, 0, 0.35)',
      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
      cursor: 'pointer',
      '&:hover': {
        backgroundColor: '#C40500',
        borderColor: '#C40500',
        boxShadow: '0 0 22px rgba(225, 6, 0, 0.5)',
        transform: 'translateY(-1px)',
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
      borderColor: 'rgba(255, 255, 255, 0.1)',
      color: '#FFFFFF',
      fontFamily: "'Inter', sans-serif",
      fontSize: '0.875rem',
      borderRadius: '0.5rem',
      minHeight: '42px',
      padding: '0.5rem 0.75rem',
      transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
      '&:focus': {
        borderColor: '#E10600',
        boxShadow: '0 0 0 2px rgba(225, 6, 0, 0.25)',
        outline: 'none',
      },
      '&::placeholder': {
        color: '#525252',
      },
    },
    formFieldLabel: {
      color: '#FFFFFF',
      fontFamily: "'Inter', sans-serif",
      fontSize: '0.75rem',
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
      marginBottom: '0.25rem',
    },
    formFieldAction: {
      color: '#A3A3A3',
      fontFamily: "'Inter', sans-serif",
      fontSize: '0.75rem',
      fontWeight: '500',
      transition: 'color 0.15s ease',
      '&:hover': {
        color: '#FFFFFF',
      },
    },
    formFieldInputShowPasswordButton: {
      color: '#A3A3A3',
      '&:hover': {
        color: '#FFFFFF',
      },
    },
    footerAction: {
      marginTop: '0.75rem',
      justifyContent: 'center',
    },
    footerActionLink: {
      color: '#FFFFFF',
      fontWeight: '600',
      textDecoration: 'underline',
      textUnderlineOffset: '3px',
      fontSize: '0.8125rem',
      transition: 'color 0.15s ease',
      '&:hover': {
        color: '#E10600',
      },
    },
    footerActionText: {
      color: '#A3A3A3',
      fontFamily: "'Inter', sans-serif",
      fontSize: '0.8125rem',
    },
    dividerRow: {
      margin: '0.75rem 0',
    },
    dividerLine: {
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
      height: '1px',
    },
    dividerText: {
      color: '#737373',
      fontSize: '0.6875rem',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      fontFamily: "'Inter', sans-serif",
      fontWeight: '600',
    },
    socialButtonsBlockButton: {
      backgroundColor: '#0B0B0B',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      color: '#FFFFFF',
      minHeight: '42px',
      borderRadius: '0.5rem',
      transition: 'all 0.15s ease',
      cursor: 'pointer',
      '&:hover': {
        backgroundColor: '#181818',
        borderColor: 'rgba(255, 255, 255, 0.22)',
      },
      '&:focus': {
        outline: 'none',
        borderColor: '#E10600',
        boxShadow: '0 0 0 2px rgba(225, 6, 0, 0.25)',
      },
    },
    socialButtonsBlockButtonText: {
      color: '#FFFFFF',
      fontWeight: '600',
      fontSize: '0.8125rem',
      fontFamily: "'Inter', sans-serif",
    },
    identityPreview: {
      backgroundColor: '#0B0B0B',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      borderRadius: '0.5rem',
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
      color: '#EF4444',
      fontSize: '0.75rem',
      fontFamily: "'Inter', sans-serif",
      marginTop: '0.2rem',
    },
    alert: {
      backgroundColor: 'rgba(69, 10, 10, 0.4)',
      border: '1px solid rgba(225, 6, 0, 0.5)',
      borderRadius: '0.5rem',
      color: '#FFFFFF',
    },
    alertText: {
      color: '#FFFFFF',
      fontSize: '0.75rem',
      fontFamily: "'Inter', sans-serif",
    },
    alertIcon: {
      color: '#E10600',
    },
    userButtonPopoverCard: {
      backgroundColor: '#181818',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      boxShadow: '0 20px 40px -5px rgba(0, 0, 0, 0.85)',
      borderRadius: '0.75rem',
    },
  },
};

export default clerkAppearance;
