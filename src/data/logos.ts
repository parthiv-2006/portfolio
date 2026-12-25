// The real logos, as each organization publishes them, for the places Parthiv has worked. They're never redrawn or recoloured.
// `mark` is the square one for a folder's tab and `wide` is for the file and the timeline. `back` is for logos that come in white.
// Harvard asks for permission before anyone uses its logo, and Applied Optimal has none online, so those two only have a drawing.
interface Logo { mark?: string; wide: string; size: [number, number]; back?: string }

export const logos: Record<string, Logo> = {
  interac: { mark: 'interac.webp', wide: 'interac.webp', size: [160, 160] },
  velox: { mark: 'velox.webp', wide: 'velox.webp', size: [170, 150] },
  genledge: { mark: 'genledge.svg', wide: 'genledge-wide.svg', size: [2000, 600] },
  blueprint: { mark: 'blueprint.webp', wide: 'blueprint-wide.svg', size: [619, 119], back: '#3376E0' },
  gdg: { mark: 'gdg.webp', wide: 'gdg-wide.webp', size: [703, 90] },
  uoft: { mark: 'uoft.webp', wide: 'uoft-wide.webp', size: [550, 200], back: '#1E3765' },
  outamation: { wide: 'outamation.webp', size: [761, 80] },
  chester: { wide: 'chester-hill.svg', size: [32, 32] },
  liberal: { wide: 'liberal.webp', size: [535, 90] },
};
