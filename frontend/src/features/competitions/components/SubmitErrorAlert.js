import React from 'react';
import { Link } from 'react-router-dom';

export function normalizeSubmitError(err, fallback = 'Unable to submit this lift.') {
  if (!err) return null;
  if (typeof err === 'string') {
    return {
      message: err,
      requiresBodyweight: /bodyweight|weight.*profile/i.test(err),
    };
  }
  const message = err.message || fallback;
  const requiresBodyweight =
    err.code === 'BODYWEIGHT_REQUIRED' || /bodyweight|weight.*profile/i.test(message);
  return { message, requiresBodyweight };
}

export function SubmitErrorAlert({ error }) {
  if (!error?.message) return null;
  return React.createElement(
    'div',
    {
      className: 'p-3 rr-alert-danger rounded-[10px] text-xs font-semibold space-y-1.5',
      role: 'alert',
    },
    React.createElement('p', null, error.message),
    error.requiresBodyweight
      ? React.createElement(
          Link,
          {
            to: '/profile',
            className: 'inline-block underline font-bold text-ink hover:text-brand transition-colors',
          },
          'Update your weight in Profile →'
        )
      : null
  );
}
