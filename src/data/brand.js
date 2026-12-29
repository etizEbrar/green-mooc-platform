// Artwork used on the certificate, in the footer and in the navigation.
// All files were supplied by the coordinator (S.I.S.E.R.A. Greece) in
// December 2026, then cropped and resized for the web. A `null` source would
// mean a file is missing: the certificate leaves that slot out entirely rather
// than printing a broken image.
//
// Paths go through BASE_URL so they resolve under the GitHub Pages
// subpath as well as at a domain root.
const asset = (file) => (file ? `${import.meta.env.BASE_URL}assets/brand/${file}` : null);

export const brand = {
  euEmblem: asset('eu-cofunded-by-the-eu.png'),

  // Mark + "credit" wordmark with dark text, for light backgrounds.
  projectLogo: asset('credit-logo.png'),
  // The mark alone, for the navigation bar and sign-in pages.
  projectMark: asset('credit-mark.png'),

  signature: asset('signature.png'),
  signatory: {
    name: null, // the coordinator's full name, printed under the signature once confirmed
    role: 'Project Coordinator, S.I.S.E.R.A. Greece'
  },

  // `stacked` marks a logo whose name sits under its symbol: it needs more
  // height than a side-by-side logo to print its name at a readable size.
  partners: [
    { name: 'S.I.S.E.R.A. Greece', src: asset('partner-sisera.png') },
    { name: 'Officine Europa APS', src: asset('partner-officine-europa.png') },
    { name: 'Akdeniz Panorama Derneği', src: asset('partner-akdeniz-panorama.png'), stacked: true }
  ]
};
