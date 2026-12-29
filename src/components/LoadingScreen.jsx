import { brand } from '../data/brand';

export default function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-screen__content">
        <div className="loading-screen__spinner" />
        <img className="loading-screen__logo-img" src={brand.projectMark} alt="" width="57" height="48" />
        <h2 className="loading-screen__title">CREDIT MOOC</h2>
        <p className="loading-screen__text">Loading your learning environment…</p>
      </div>
    </div>
  );
}
