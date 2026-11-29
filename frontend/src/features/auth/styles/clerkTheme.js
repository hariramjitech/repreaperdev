import { getClerkPalette } from '../../../styles/themeTokens';

/**
 * Clerk appearance helper synchronized with Light & Dark themes.
 */
export function getClerkAppearance(isLight = false) {
  const {
    bg,
    inputBg,
    surface2,
    border,
    ink,
    ink2,
    accent,
    accentHover,
    textOnAccent,
    alertBg,
    alertBorder,
  } = getClerkPalette(isLight);

  return {
    layout: {
      socialButtonsPlacement: 'bottom',
      socialButtonsVariant: 'blockButton',
      showOptionalFields: false,
    },
    variables: {
      colorPrimary: accent,
      colorBackground: bg,
      colorInputBackground: inputBg,
      colorInputText: ink,
      colorText: ink,
      colorTextSecondary: ink2,
      colorTextOnPrimaryBackground: textOnAccent,
      colorDanger: accent,
      colorNeutral: ink,
      borderRadius: '0.5rem',
      fontFamily: "'Inter', sans-serif",
      fontSize: '0.875rem',
    },
    elements: {
      rootBox: { width: '100%', maxWidth: '100%' },
      cardBox: { width: '100%', maxWidth: '100%', boxShadow: 'none' },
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
      header: { marginBottom: '0.75rem' },
      headerTitle: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontSize: '1.125rem',
        fontWeight: '700',
        color: ink,
        textAlign: 'center',
      },
      headerSubtitle: {
        fontFamily: "'Inter', sans-serif",
        color: ink2,
        fontSize: '0.8125rem',
        fontWeight: '400',
        textAlign: 'center',
        marginTop: '0.2rem',
      },
      formButtonPrimary: {
        backgroundColor: accent,
        border: '1px solid transparent',
        color: textOnAccent,
        fontFamily: "'Inter', sans-serif",
        fontWeight: '600',
        fontSize: '0.875rem',
        padding: '0.625rem 1rem',
        minHeight: '42px',
        borderRadius: '0.5rem',
        boxShadow: 'none',
        cursor: 'pointer',
        '&:hover': { backgroundColor: accentHover },
      },
      formFieldInput: {
        backgroundColor: inputBg,
        borderColor: border,
        color: ink,
        fontFamily: "'Inter', sans-serif",
        fontSize: '0.875rem',
        borderRadius: '0.5rem',
        minHeight: '42px',
        padding: '0.5rem 0.75rem',
        '&:focus': {
          borderColor: accent,
          outline: 'none',
        },
      },
      formFieldLabel: {
        color: ink2,
        fontFamily: "'Inter', sans-serif",
        fontSize: '0.75rem',
        fontWeight: '600',
        marginBottom: '0.25rem',
      },
      formFieldAction: {
        color: ink2,
        fontFamily: "'Inter', sans-serif",
        fontSize: '0.75rem',
        fontWeight: '500',
        '&:hover': { color: ink },
      },
      formFieldInputShowPasswordButton: {
        color: ink2,
        '&:hover': { color: ink },
      },
      footerAction: { marginTop: '0.75rem', justifyContent: 'center' },
      footerActionLink: {
        color: ink,
        fontWeight: '600',
        textDecoration: 'underline',
        textUnderlineOffset: '3px',
        fontSize: '0.8125rem',
        '&:hover': { color: accent },
      },
      footerActionText: {
        color: ink2,
        fontFamily: "'Inter', sans-serif",
        fontSize: '0.8125rem',
      },
      dividerRow: { margin: '0.75rem 0' },
      dividerLine: { backgroundColor: border, height: '1px' },
      dividerText: {
        color: ink2,
        fontSize: '0.75rem',
        fontFamily: "'Inter', sans-serif",
        fontWeight: '500',
      },
      socialButtonsBlockButton: {
        backgroundColor: surface2,
        borderColor: border,
        color: ink,
        minHeight: '42px',
        borderRadius: '0.5rem',
        cursor: 'pointer',
        '&:hover': { borderColor: ink2 },
      },
      socialButtonsBlockButtonText: {
        color: ink,
        fontWeight: '600',
        fontSize: '0.8125rem',
        fontFamily: "'Inter', sans-serif",
      },
      identityPreview: {
        backgroundColor: surface2,
        borderColor: border,
        borderRadius: '0.5rem',
      },
      identityPreviewText: { color: ink, fontFamily: "'Inter', sans-serif" },
      identityPreviewEditButton: { color: ink2, '&:hover': { color: ink } },
      formFieldErrorText: {
        color: accent,
        fontSize: '0.75rem',
        fontFamily: "'Inter', sans-serif",
        marginTop: '0.2rem',
      },
      alert: {
        backgroundColor: alertBg,
        border: `1px solid ${alertBorder}`,
        borderRadius: '0.5rem',
        color: ink,
      },
      alertText: { color: ink, fontSize: '0.75rem', fontFamily: "'Inter', sans-serif" },
      alertIcon: { color: accent },
      userButtonPopoverCard: {
        backgroundColor: bg,
        border: `1px solid ${border}`,
        borderRadius: '0.75rem',
      },
    },
  };
}

export const clerkAppearance = getClerkAppearance(false);
export default clerkAppearance;
