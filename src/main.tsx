import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';

const root = createRoot(document.getElementById('root')!);

if (
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).has('iconPreview')
) {
  import('./components/IconPreviewPage.tsx').then(({IconPreviewPage}) => {
    root.render(
      <ErrorBoundary>
        <IconPreviewPage />
      </ErrorBoundary>
    );
  });
} else {
  root.render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
