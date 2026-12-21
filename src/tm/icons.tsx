// Icons used by the React pages (the same SVG as ICO / NMARK in legacy.js).
export const IcoPlus = () => <svg className="bi" viewBox="0 0 16 16" fill="currentColor"><path d="M7.2 2h1.6v5.2H14v1.6H8.8V14H7.2V8.8H2V7.2h5.2z" /></svg>;
export const IcoImport = () => <svg className="bi" viewBox="0 0 16 16" fill="currentColor"><path d="M1 3h5l1.5 1.5H15V13H1z" opacity=".45" /><path d="M7.2 6h1.6v3.1l1.3-1.3 1.1 1.1L8 12 4.8 8.9l1.1-1.1 1.3 1.3z" /></svg>;
export const IcoTrophy = () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12v2h3v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 16.9V19h4v2H7v-2h4v-2.1A6 6 0 0 1 7.6 13 5 5 0 0 1 3 8V5h3zm0 4H5v1a3 3 0 0 0 1.2 2.4A6 6 0 0 1 6 9zm12 0v2c0 .5 0 1-.2 1.4A3 3 0 0 0 19 8V7z" /></svg>;
/** the NREL Engine mark */
export const Mark = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="miter" aria-hidden="true">
    <path d="M2.5 8V37.5H12V24.5L25 37.5" /><path d="M37.5 32V2.5H28V15.5L15 2.5" /><path d="M6.5 2.5 37.5 33.5M2.5 6.5 33.5 37.5" />
  </svg>
);
