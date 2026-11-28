/**
 * Clerk appearance helper synchronized with Light & Dark themes.
 */
export function getClerkAppearance(isLight = false) {
  const bg = isLight ? '#FFFFFF' : '#131316';
  const inputBg = isLight ? '#FFFFFF' : '#0F0F12';
  const surface2 = isLight ? '#F1F2F4' : '#1B1B1F';
  const border = isLight ? '#D4D4D8' : '#2E2E36';
  const ink = isLight ? '#111827' : '#F4F4F5';
  const ink2 = isLight ? '#4B5563' : '#A1A1AA';
  const accent = '#DC2626';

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
      colorTextOnPrimaryBackground: '#FFFFFF',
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
        color: '#FFFFFF',
        fontFamily: "'Inter', sans-serif",
        fontWeight: '600',
        fontSize: '0.875rem',
        padding: '0.625rem 1rem',
        minHeight: '42px',
        borderRadius: '0.5rem',
        boxShadow: 'none',
        cursor: 'pointer',
        '&:hover': { backgroundColor: '#B91C1C' },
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
        backgroundColor: isLight ? '#FEF2F2' : 'rgba(220,38,38,0.12)',
        border: `1px solid ${isLight ? '#FECACA' : 'rgba(220,38,38,0.35)'}`,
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
