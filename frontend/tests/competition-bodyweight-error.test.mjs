import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import {
  normalizeSubmitError,
  SubmitErrorAlert,
} from '../src/features/competitions/components/SubmitErrorAlert.js';

test('Competition submit error alert links to profile when bodyweight is required', () => {
  const bwError = normalizeSubmitError({
    code: 'BODYWEIGHT_REQUIRED',
    message: 'Please add your bodyweight to your profile before submitting to a relative-strength competition.',
  });
  assert.equal(bwError.requiresBodyweight, true);

  const html = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(SubmitErrorAlert, { error: bwError })
    )
  );
  assert.match(html, /Please add your bodyweight to your profile/);
  assert.match(html, /href="\/profile"/);
  assert.match(html, /Update your weight in Profile/);

  const genericError = normalizeSubmitError({
    code: 'CONFLICT',
    message: 'This workout session has already been submitted to this competition.',
  });
  assert.equal(genericError.requiresBodyweight, false);

  const genericHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(SubmitErrorAlert, { error: genericError })
    )
  );
  assert.match(genericHtml, /already been submitted/);
  assert.equal(genericHtml.includes('/profile'), false);
});
