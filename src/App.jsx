import React from 'react';
import { RubiksCube3D } from './components/RubiksCube3D';
import { I18nProvider } from './i18n';

function App() {
  return (
    <I18nProvider>
      <RubiksCube3D />
    </I18nProvider>
  );
}

export default App;
