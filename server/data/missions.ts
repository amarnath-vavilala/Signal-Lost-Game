import type {
  CipherMethod,
  MissionDifficulty,
  PublicMission,
  SignalTelemetry,
} from '../../src/shared/types.js';
import { generateCiphertext } from './ciphers.js';

export interface ServerMission {
  id: string;
  missionNumber: number;
  title: string;
  codename: string;
  difficulty: MissionDifficulty;
  sector: string;
  briefing: string;
  interceptSource: string;
  estimatedMinutes: number;
  baseScore: number;
  xpReward: number;
  stage1: {
    prompt: string;
    telemetry: SignalTelemetry;
    options: { id: string; label: string; description: string }[];
    correctOptionId: string;
    explanation: string;
  };
  stage2: {
    prompt: string;
    method: CipherMethod;
    cipherParam?: number | string;
    plaintext: string;
    interceptedCiphertext: string;
    contextNote: string;
    hints: string[];
  };
  stage3: {
    prompt: string;
    transmissionFragment: string;
    extractionClue: string;
    inputHint: string;
    acceptedAnswers: string[];
    explanation: string;
  };
}

const ALL_METHODS: CipherMethod[] = [
  'Caesar',
  'Atbash',
  'Binary',
  'Morse',
  'Substitution',
];

function createMission(
  cfg: Omit<ServerMission, 'stage2'> & {
    stage2: Omit<ServerMission['stage2'], 'interceptedCiphertext'>;
  }
): ServerMission {
  return {
    ...cfg,
    stage2: {
      ...cfg.stage2,
      interceptedCiphertext: generateCiphertext(
        cfg.stage2.method,
        cfg.stage2.plaintext,
        cfg.stage2.cipherParam
      ),
    },
  };
}

export const MISSIONS: ServerMission[] = [
  createMission({
    id: 'mission-01',
    missionNumber: 1,
    title: 'Silent Beacon at Meridian',
    codename: 'OP-MERIDIAN',
    difficulty: 'Standard',
    sector: 'North Atlantic Relay',
    briefing:
      'An unmanned hydrophone buoy near Sector 4G resumed transmitting after eleven months of radio silence. Isolate the carrier signature, crack the cipher burst, and recover the extraction rendezvous.',
    interceptSource: 'SAT-RECON-04 · 142.85 MHz',
    estimatedMinutes: 4,
    baseScore: 400,
    xpReward: 150,
    stage1: {
      prompt:
        'Examine the intercepted carrier telemetry and raw burst frame. Which signal pattern is present?',
      telemetry: {
        frequencyMhz: 142.85,
        modulation: 'OOK Pulse Train',
        originSector: 'Sector 4G · North Atlantic',
        rawSignalDisplay:
          'SYNC[1010] :: BURST_150ms / GAP_150ms / BURST_450ms / GAP_450ms / BURST_150ms',
        waveformBars: [18, 86, 14, 88, 12, 90, 89, 88, 15, 16, 15, 86, 20, 84, 15],
        noiseFloorDb: -94,
        transmissionTimestamp: '03:14:09 UTC',
      },
      options: [
        {
          id: 'ook-morse',
          label: '1:3 Ratio Pulse-Keyed Timing',
          description: 'Discrete short and long carrier pulses matching Morse-timing intervals.',
        },
        {
          id: 'broadband-noise',
          label: 'Gaussian Broadband White Noise',
          description: 'Uncorrelated thermal radiation with uniform spectral density.',
        },
        {
          id: 'fhss-hop',
          label: 'Rapid Frequency-Hopping Spread Spectrum',
          description: 'Sub-millisecond carrier hops across 64 non-contiguous channels.',
        },
        {
          id: 'doppler-chirp',
          label: 'Orbital Doppler Sweep',
          description: 'Continuous linear frequency drift caused by low-orbit satellite pass.',
        },
      ],
      correctOptionId: 'ook-morse',
      explanation:
        'The 150ms vs 450ms pulse duration exhibits an exact 1:3 dot-to-dash OOK keying ratio.',
    },
    stage2: {
      prompt: 'Identify the cipher method and decode the intercepted payload.',
      method: 'Caesar',
      cipherParam: 3,
      plaintext: 'DOCK SEVEN AT DAWN',
      contextNote: 'Header metadata contains rotation marker: +03.',
      hints: [
        'Each letter has been shifted forward by a fixed offset in the standard 26-letter alphabet.',
        'The header marker +03 indicates a classic Caesar shift of 3 positions (D -> A, G -> D).',
        'First two words decode to: DOCK SEVEN.',
      ],
    },
    stage3: {
      prompt:
        'Combine the decoded Stage 2 phrase with the extraction fragment to determine the final agent passcode.',
      transmissionFragment:
        'EXTRACT FORMAT: [WORD 1] + [WORD 4] · TARGET HASH: 2 WORDS',
      extractionClue:
        'Take the first and last words of the decoded Stage 2 message in order, separated by a space.',
      inputHint: 'Two words from the decoded message (e.g., PIER NIGHT)',
      acceptedAnswers: ['DOCK DAWN'],
      explanation:
        'Word 1 (DOCK) and Word 4 (DAWN) form the rendezvous confirmation code DOCK DAWN.',
    },
  }),

  createMission({
    id: 'mission-02',
    missionNumber: 2,
    title: 'Mirror Protocol',
    codename: 'OP-REFLECTION',
    difficulty: 'Standard',
    sector: 'Zurich Fiber Backbone',
    briefing:
      'Packet sniffers captured an unauthorized outbound burst leaving a decommissioned financial vault. Determine the framing signature and reverse the symmetrical alphabet cipher.',
    interceptSource: 'TAP-ZRH-09 · 433.92 MHz',
    estimatedMinutes: 5,
    baseScore: 400,
    xpReward: 160,
    stage1: {
      prompt:
        'Review the spectrum frame below and classify the transmission anomaly.',
      telemetry: {
        frequencyMhz: 433.92,
        modulation: 'Symmetric Mirror Framing',
        originSector: 'Zurich Node ZRH-09',
        rawSignalDisplay:
          'PREAMBLE: 0xAA 0x55 | MIRROR_PAIR: [Z<->A, Y<->B] | CHECKSUM: VALID',
        waveformBars: [25, 42, 68, 92, 68, 42, 25, 25, 42, 68, 92, 68, 42, 25, 18],
        noiseFloorDb: -89,
        transmissionTimestamp: '05:42:18 UTC',
      },
      options: [
        {
          id: 'symmetric-burst',
          label: 'Palindromic Symmetric Amplitude Burst',
          description: 'Envelope rises and falls identically around a central peak.',
        },
        {
          id: 'sawtooth-ramp',
          label: 'Asymmetric Sawtooth Carrier',
          description: 'Linear ramp-up followed by instantaneous phase reset.',
        },
        {
          id: 'burst-dropout',
          label: 'Multipath Signal Fadeout',
          description: 'Random destructive interference caused by urban reflections.',
        },
        {
          id: 'subcarrier-jam',
          label: 'Narrowband Continuous Jamming',
          description: 'Sustained flat-top carrier saturation across the channel.',
        },
      ],
      correctOptionId: 'symmetric-burst',
      explanation:
        'The waveform bars mirror symmetrically (25-42-68-92-68-42-25), matching the preamble framing.',
    },
    stage2: {
      prompt: 'Identify the encryption method and decode the intercepted message.',
      method: 'Atbash',
      plaintext: 'VAULT KEY IS EMBER',
      contextNote: 'Alphabet inversion detected: A maps to Z, B maps to Y.',
      hints: [
        'This monoalphabetic cipher reverses the alphabet completely (first letter becomes last).',
        'Use the Atbash table: A<->Z, B<->Y, C<->X, D<->W, E<->V...',
        'First two words decode to: VAULT KEY.',
      ],
    },
    stage3: {
      prompt:
        'Extract the final target keyword using the Stage 2 plaintext and routing directive.',
      transmissionFragment:
        'DIRECTIVE: ISOLATE THE NOUN FOLLOWING "IS" AND APPEND SECTOR CODE 09',
      extractionClue:
        'Take the final word of the decoded Stage 2 message followed by 09 (space or no space accepted).',
      inputHint: 'Keyword + 09 (e.g., FLAME 09)',
      acceptedAnswers: ['EMBER 09', 'EMBER09'],
      explanation:
        'Combining the vault key EMBER with sector code 09 yields EMBER 09.',
    },
  }),

  createMission({
    id: 'mission-03',
    missionNumber: 3,
    title: 'Zero-One Drift',
    codename: 'OP-OCTET',
    difficulty: 'Standard',
    sector: 'Reykjavik Geothermal Grid',
    briefing:
      'Substation telemetry carries covert data hidden inside idle status frames. Identify the digital bitstream modulation and convert the raw octets to plaintext.',
    interceptSource: 'SCADA-RKV-12 · 868.10 MHz',
    estimatedMinutes: 5,
    baseScore: 400,
    xpReward: 165,
    stage1: {
      prompt:
        'Analyze the bitstream framing and choose the matching signal classification.',
      telemetry: {
        frequencyMhz: 868.1,
        modulation: '2-FSK Digital Octet',
        originSector: 'Reykjavik Grid · Substation 12',
        rawSignalDisplay:
          'FRAME_LEN: 8 BITS/BYTE | HIGH=0100xxxx | LOW=00100000 | BAUD: 1200',
        waveformBars: [15, 85, 15, 15, 15, 85, 15, 85, 15, 85, 85, 15, 15, 85, 15],
        noiseFloorDb: -98,
        transmissionTimestamp: '01:08:55 UTC',
      },
      options: [
        {
          id: 'digital-fsk',
          label: 'Two-Level Binary FSK Octets',
          description: 'Sharp binary transitions grouped into fixed 8-bit ASCII frames.',
        },
        {
          id: 'analog-am',
          label: 'Double-Sideband Analog Voice',
          description: 'Continuous amplitude envelope shaped by human speech frequencies.',
        },
        {
          id: 'radar-chirp',
          label: 'Maritime Pulse Radar Echo',
          description: 'High-power microsecond spikes with long silent listening windows.',
        },
        {
          id: 'solar-burst',
          label: 'Ionospheric Solar Interference',
          description: 'Slowly drifting low-frequency noise floor elevation.',
        },
      ],
      correctOptionId: 'digital-fsk',
      explanation:
        'Uniform high/low amplitude levels (15 / 85) with 8-bit framing indicate binary 2-FSK ASCII octets.',
    },
    stage2: {
      prompt: 'Identify the encoding format and decode the 8-bit sequence.',
      method: 'Binary',
      plaintext: 'NODE ICE',
      contextNote: 'Standard 8-bit ASCII encoding (01000001 = A, 00100000 = space).',
      hints: [
        'Each 8-bit group represents one uppercase ASCII character.',
        '01001110 = 78 = N, 01001111 = 79 = O, 01000100 = 68 = D, 01000101 = 69 = E.',
        'The second word starts with I (01001001) and has 3 letters.',
      ],
    },
    stage3: {
      prompt:
        'Cross-reference the decoded node name with the grid override formula.',
      transmissionFragment:
        'OVERRIDE: REVERSE THE SECOND WORD + KEEP THE FIRST WORD',
      extractionClue:
        'Keep the first word intact, then reverse the spelling of the second word.',
      inputHint: 'Two words separated by a space',
      acceptedAnswers: ['NODE ECI'],
      explanation:
        'Keeping NODE and reversing ICE produces the substation override NODE ECI.',
    },
  }),

  createMission({
    id: 'mission-04',
    missionNumber: 4,
    title: 'Coastal Distress Echo',
    codename: 'OP-LIGHTHOUSE',
    difficulty: 'Standard',
    sector: 'Bering Strait',
    briefing:
      'An automated maritime repeater is broadcasting a short-range burst beneath commercial shipping chatter. Isolate the audio pulse cadence and transcribe the call.',
    interceptSource: 'VHF-CH16-ALT · 156.80 MHz',
    estimatedMinutes: 4,
    baseScore: 400,
    xpReward: 155,
    stage1: {
      prompt: 'Inspect the VHF pulse cadence and determine the signal type.',
      telemetry: {
        frequencyMhz: 156.8,
        modulation: 'CW Continuous Wave',
        originSector: 'Bering Strait · Buoy 07',
        rawSignalDisplay:
          'TONE: 800Hz | INTER-CHAR_GAP: 3x UNIT | WORD_SLASH: 7x UNIT',
        waveformBars: [12, 90, 90, 90, 12, 90, 12, 90, 12, 12, 12, 90, 90, 90, 12],
        noiseFloorDb: -91,
        transmissionTimestamp: '07:22:41 UTC',
      },
      options: [
        {
          id: 'cw-telegraphy',
          label: '800Hz Continuous-Wave Telegraphy',
          description: 'Narrowband single-tone keying with 3-unit letter and 7-unit word gaps.',
        },
        {
          id: 'ais-transponder',
          label: 'AIS Vessel Telemetry Packet',
          description: '9600 bps GMSK burst containing GPS vessel heading vectors.',
        },
        {
          id: 'vhf-squelch',
          label: 'Unmodulated Squelch Tail',
          description: 'Brief white-noise burst following microphone key-up.',
        },
        {
          id: 'weather-fax',
          label: 'HF Weather Facsimile Scanline',
          description: '120 lines-per-minute grayscale tonal modulation.',
        },
      ],
      correctOptionId: 'cw-telegraphy',
      explanation:
        'An 800Hz narrowband tone with 3-unit letter and 7-unit word spacing is classic CW Morse telegraphy.',
    },
    stage2: {
      prompt: 'Select the matching cipher/code format and transcribe the message.',
      method: 'Morse',
      plaintext: 'SHIP WEST BOUND',
      contextNote: 'Slash (/) marks word boundaries.',
      hints: [
        'Dots (.) and dashes (-) represent International Morse Code characters.',
        '... = S, .... = H, .. = I, .--. = P.',
        'The middle word is a compass direction of 4 letters.',
      ],
    },
    stage3: {
      prompt:
        'Compute the final tracking code from the decoded vessel heading.',
      transmissionFragment:
        'VECTOR RULE: COMBINE FIRST LETTER OF EACH WORD + BEARING 270',
      extractionClue:
        'Take the initials of the three decoded words followed by 270 (e.g., ABC 270).',
      inputHint: '3 initials + 270',
      acceptedAnswers: ['SWB 270', 'SWB270'],
      explanation:
        'Initials of SHIP WEST BOUND (SWB) plus western bearing 270 yield SWB 270.',
    },
  }),

  createMission({
    id: 'mission-05',
    missionNumber: 5,
    title: 'Keyword Vault',
    codename: 'OP-CIPHERLOCK',
    difficulty: 'Classified',
    sector: 'Geneva Diplomatic Annex',
    briefing:
      'Diplomatic courier traffic shows a non-uniform letter frequency distribution that resists simple rotation shifts. Identify the keyed substitution structure and break the passphrase.',
    interceptSource: 'DIP-SAT-02 · 2.41 GHz',
    estimatedMinutes: 6,
    baseScore: 550,
    xpReward: 210,
    stage1: {
      prompt:
        'Compare the spectral profile and letter entropy readout to identify the signal signature.',
      telemetry: {
        frequencyMhz: 2410.0,
        modulation: 'Encrypted Burst QPSK',
        originSector: 'Geneva Annex · Node 02',
        rawSignalDisplay:
          'INDEX_OF_COINCIDENCE: 0.066 | UNIQUE_SYMBOLS: 26 | KEYWORD_SEED: 5_CHAR',
        waveformBars: [30, 52, 74, 61, 88, 44, 79, 65, 91, 38, 69, 55, 82, 47, 33],
        noiseFloorDb: -86,
        transmissionTimestamp: '11:05:33 UTC',
      },
      options: [
        {
          id: 'mono-qpsk',
          label: 'QPSK Burst Carrying Monoalphabetic Text',
          description: 'Index of Coincidence ~0.066 matches natural language letter frequency.',
        },
        {
          id: 'otp-random',
          label: 'True One-Time Pad Stream',
          description: 'Flat uniform entropy (~0.038 IoC) with zero statistical leakage.',
        },
        {
          id: 'analog-fm',
          label: 'Wideband FM Broadcast Carrier',
          description: '200 kHz deviation stereo multiplex baseband.',
        },
        {
          id: 'thermal-drift',
          label: 'Oscillator Thermal Drift',
          description: 'Unmodulated carrier wandering due to crystal temperature shift.',
        },
      ],
      correctOptionId: 'mono-qpsk',
      explanation:
        'An Index of Coincidence near 0.066 proves a monoalphabetic cipher preserving English letter frequencies.',
    },
    stage2: {
      prompt: 'Identify the cipher type and recover the plaintext directive.',
      method: 'Substitution',
      cipherParam: 'GHOST',
      plaintext: 'MEET AT PIER NINE',
      contextNote:
        'Keyed alphabet starts with a 5-letter covert agency keyword (G-H-O-S-T), followed by remaining letters A-Z.',
      hints: [
        'This is a keyed monoalphabetic substitution cipher using the keyword GHOST.',
        'Cipher alphabet: A->G, B->H, C->O, D->S, E->T, F->A, G->B, H->C, I->D, J->E, K->F, L->I, M->J...',
        'First two words decode to: MEET AT.',
      ],
    },
    stage3: {
      prompt:
        'Derive the final extraction token from the decoded location and time.',
      transmissionFragment:
        'AUTH TOKEN: [LOCATION WORD] + [NUMERIC DIGIT FOR LAST WORD]',
      extractionClue:
        'Replace the final word of the decoded message with its digit and pair it with the third word.',
      inputHint: 'Word + single digit (e.g., DOCK 4)',
      acceptedAnswers: ['PIER 9', 'PIER9'],
      explanation:
        'PIER paired with the numeric digit for NINE produces PIER 9.',
    },
  }),

  createMission({
    id: 'mission-06',
    missionNumber: 6,
    title: 'Orbital Ghost',
    codename: 'OP-APOGEE',
    difficulty: 'Classified',
    sector: 'Low Earth Orbit · Track 19',
    briefing:
      'A deorbited telemetry satellite blinked alive over the Southern Ocean, broadcasting a Doppler-shifted burst rotated by thirteen places.',
    interceptSource: 'DEEP-TRACK-19 · 137.50 MHz',
    estimatedMinutes: 5,
    baseScore: 550,
    xpReward: 205,
    stage1: {
      prompt:
        'Inspect the orbital pass spectrogram and select the correct transmission signature.',
      telemetry: {
        frequencyMhz: 137.5,
        modulation: 'APT / Doppler Shifted',
        originSector: 'LEO Track 19 · Southern Ocean',
        rawSignalDisplay:
          'DOPPLER_DRIFT: -3.2 kHz -> +3.2 kHz | WINDOW: 410s | ROT_MARKER: 13',
        waveformBars: [22, 34, 48, 63, 78, 91, 95, 88, 74, 59, 45, 31, 22, 18, 15],
        noiseFloorDb: -95,
        transmissionTimestamp: '14:49:12 UTC',
      },
      options: [
        {
          id: 'leo-doppler',
          label: 'Overhead Orbital Pass Doppler Curve',
          description: 'Smooth bell-shaped signal strength peak with symmetric frequency shift.',
        },
        {
          id: 'ground-cable',
          label: 'Terrestrial Coaxial Leakage',
          description: 'Constant-amplitude hum locked precisely to 60Hz mains harmonics.',
        },
        {
          id: 'lightning-sferic',
          label: 'Atmospheric Lightning Static',
          description: 'Sub-millisecond broadband spikes with random arrival times.',
        },
        {
          id: 'gps-spoof',
          label: 'Constant-Power L1 Jammer',
          description: 'Flat high-amplitude plateau saturating the receiver front end.',
        },
      ],
      correctOptionId: 'leo-doppler',
      explanation:
        'The smooth rise-and-fall amplitude bell and +/-3.2 kHz Doppler drift confirm a low-Earth orbital pass.',
    },
    stage2: {
      prompt: 'Identify the cipher family and decrypt the satellite payload.',
      method: 'Caesar',
      cipherParam: 13,
      plaintext: 'ORBIT DECAY IMMINENT',
      contextNote: 'Symmetric 13-step rotation (ROT-13).',
      hints: [
        'ROT-13 is a self-inverting Caesar cipher with a shift of 13.',
        'Applying a shift of 13 again recovers the original text (B->O, E->R, O->B).',
        'The first word is ORBIT and the last word starts with IMM...',
      ],
    },
    stage3: {
      prompt:
        'Extract the telemetry alert code required by Mission Control.',
      transmissionFragment:
        'ALERT CODE: [FIRST 3 LETTERS OF EACH DECODED WORD JOINED WITH HYPHENS]',
      extractionClue:
        'Take the first 3 letters of ORBIT, DECAY, and IMMINENT joined by hyphens (XXX-XXX-XXX).',
      inputHint: 'XXX-XXX-XXX format',
      acceptedAnswers: ['ORB-DEC-IMM', 'ORB DEC IMM'],
      explanation:
        'First three letters of ORBIT DECAY IMMINENT yield ORB-DEC-IMM.',
    },
  }),

  createMission({
    id: 'mission-07',
    missionNumber: 7,
    title: 'Subsea Cable Tap',
    codename: 'OP-TRENCH',
    difficulty: 'Classified',
    sector: 'Mariana Relay Station',
    briefing:
      'Acoustic sensors near a trans-Pacific fiber splice detected an inductive tap exfiltrating binary packets. Verify the tap signature and decode the leaked coordinates.',
    interceptSource: 'HYDRO-PAC-03 · 64.20 kHz',
    estimatedMinutes: 6,
    baseScore: 550,
    xpReward: 220,
    stage1: {
      prompt: 'Identify the inductive tap pattern from the acoustic monitor.',
      telemetry: {
        frequencyMhz: 0.064,
        modulation: 'Inductive Baseband ASK',
        originSector: 'Mariana Splice · Depth 4100m',
        rawSignalDisplay:
          'CARRIER: 64.2kHz VLF | BIT_TIMING: 8-BIT ASCII | BURST_DUTY: 50%',
        waveformBars: [10, 82, 10, 82, 82, 10, 10, 82, 82, 10, 82, 10, 82, 82, 10],
        noiseFloorDb: -102,
        transmissionTimestamp: '16:17:04 UTC',
      },
      options: [
        {
          id: 'vlf-ask',
          label: 'VLF Inductive Baseband Keying',
          description: 'Stepped binary amplitude levels synchronized to an 8-bit clock.',
        },
        {
          id: 'cetacean-click',
          label: 'Biological Whale Echolocation',
          description: 'Irregular wideband sonar clicks with decaying reverberation tails.',
        },
        {
          id: 'seismic-tremor',
          label: 'Subduction Plate Micro-Tremor',
          description: 'Ultra-low frequency (<20Hz) continuous rumble.',
        },
        {
          id: 'propeller-cavitation',
          label: 'Surface Vessel Propeller Noise',
          description: 'Rhythmic low-frequency blade-rate modulation.',
        },
      ],
      correctOptionId: 'vlf-ask',
      explanation:
        'Stepped binary amplitude levels synchronized on a 64.2kHz VLF carrier indicate an inductive data tap.',
    },
    stage2: {
      prompt: 'Select the encoding format and decode the exfiltrated ASCII.',
      method: 'Binary',
      plaintext: 'SECTOR FOUR',
      contextNote: '8-bit ASCII octets separated by spaces.',
      hints: [
        'Convert each 8-bit binary octet to decimal, then look up its ASCII letter.',
        '01010011=S, 01000101=E, 01000011=C, 01010100=T, 01001111=O, 01010010=R.',
        'The second word is a spelled-out number between ONE and NINE.',
      ],
    },
    stage3: {
      prompt: 'Generate the splice isolation key from the decoded sector.',
      transmissionFragment:
        'ISOLATION KEY: [FIRST LETTER OF WORD 1] + "-" + [DIGIT OF WORD 2] + "00"',
      extractionClue:
        'Take S from SECTOR, a hyphen, and the numeric form of FOUR followed by 00.',
      inputHint: 'Format: X-000',
      acceptedAnswers: ['S-400', 'S400'],
      explanation:
        'S combined with 400 yields the isolation key S-400.',
    },
  }),

  createMission({
    id: 'mission-08',
    missionNumber: 8,
    title: 'Blackbox Telemetry',
    codename: 'OP-BLACKBOX',
    difficulty: 'Classified',
    sector: 'Svalbard Arctic Vault',
    briefing:
      'An encrypted maintenance beacon inside the Arctic seed perimeter broadcast a reversed-alphabet distress log before shutting down.',
    interceptSource: 'ARC-BEACON-08 · 406.02 MHz',
    estimatedMinutes: 5,
    baseScore: 550,
    xpReward: 215,
    stage1: {
      prompt: 'Determine which emergency beacon mode is shown in the capture.',
      telemetry: {
        frequencyMhz: 406.02,
        modulation: 'BPSK Emergency Burst',
        originSector: 'Svalbard Perimeter · Gate B',
        rawSignalDisplay:
          'FREQ: 406.025 MHz COSPAS | FRAME_SYNC: 15-BIT | INVERSION_FLAG: TRUE',
        waveformBars: [12, 12, 85, 85, 85, 14, 85, 14, 85, 85, 14, 14, 85, 12, 12],
        noiseFloorDb: -93,
        transmissionTimestamp: '19:33:50 UTC',
      },
      options: [
        {
          id: 'cospas-burst',
          label: '406MHz Phase-Modulated Distress Burst',
          description: 'Crisp gated digital packet inside a quiet noise floor.',
        },
        {
          id: 'aurora-scatter',
          label: 'Geomagnetic Auroral Backscatter',
          description: 'Rapid fluttering distortion across wide HF spectrum.',
        },
        {
          id: 'microwave-link',
          label: 'Continuous 18GHz Point-to-Point Trunk',
          description: 'Uninterrupted high-bandwidth multi-carrier constellation.',
        },
        {
          id: 'am-aviation',
          label: '121.5MHz Analog Swept Siren',
          description: 'Continuous downward audio pitch sweep.',
        },
      ],
      correctOptionId: 'cospas-burst',
      explanation:
        '406.025 MHz with 15-bit frame sync corresponds to a gated digital distress beacon burst.',
    },
    stage2: {
      prompt: 'Identify the cipher and decode the inverted message.',
      method: 'Atbash',
      plaintext: 'POWER GRID CRITICAL',
      contextNote: 'Symmetrical alphabet reflection (Z=A, Y=B, X=C).',
      hints: [
        'No shift key is needed; reflect every letter across the midpoint of the alphabet.',
        'K->P, L->O, D->W, V->E, I->R gives POWER.',
        'The final word describes an urgent emergency state (8 letters).',
      ],
    },
    stage3: {
      prompt:
        'Synthesize the Arctic dispatch confirmation code.',
      transmissionFragment:
        'DISPATCH CODE: [MIDDLE WORD] + " " + [FIRST 4 LETTERS OF LAST WORD]',
      extractionClue:
        'Combine the second word of the plaintext with the first four letters of the third word.',
      inputHint: 'WORD XXXX format',
      acceptedAnswers: ['GRID CRIT'],
      explanation:
        'GRID plus the first four letters of CRITICAL forms GRID CRIT.',
    },
  }),

  createMission({
    id: 'mission-09',
    missionNumber: 9,
    title: 'Dead Drop at Midnight',
    codename: 'OP-NOCTURNE',
    difficulty: 'Black Ops',
    sector: 'Prague Old Town',
    briefing:
      'Field surveillance picked up a micro-power covert transmitter pulsing from a clocktower alcove. Crack the rotated courier message and identify the drop zone.',
    interceptSource: 'COVERT-PRG-11 · 915.40 MHz',
    estimatedMinutes: 7,
    baseScore: 700,
    xpReward: 270,
    stage1: {
      prompt: 'Classify the covert burst profile captured by the street van.',
      telemetry: {
        frequencyMhz: 915.4,
        modulation: 'Burst LoRa Chirp',
        originSector: 'Prague Sector 1 · Clocktower',
        rawSignalDisplay:
          'TX_POWER: -12 dBm | DUTY_CYCLE: 2.4% | SHIFT_HEADER: +07',
        waveformBars: [14, 15, 13, 16, 72, 88, 94, 68, 14, 15, 13, 14, 15, 12, 14],
        noiseFloorDb: -97,
        transmissionTimestamp: '23:58:02 UTC',
      },
      options: [
        {
          id: 'low-duty-burst',
          label: 'Ultra-Low Duty-Cycle Micro-Burst',
          description: 'Brief isolated chirp rising sharply out of background noise.',
        },
        {
          id: 'continuous-tv',
          label: 'DVB-T Television Multiplex',
          description: 'Flat 8MHz OFDM block occupying 100% duty cycle.',
        },
        {
          id: 'bluetooth-audio',
          label: 'Continuous A2DP Audio Stream',
          description: 'Dense periodic packets every 1.25ms across 79 channels.',
        },
        {
          id: 'mains-ripple',
          label: '50Hz Transformer Hum',
          description: 'Steady low-frequency harmonic comb.',
        },
      ],
      correctOptionId: 'low-duty-burst',
      explanation:
        'A 2.4% duty cycle at -12 dBm indicates an anti-DF micro-burst covert transmission.',
    },
    stage2: {
      prompt: 'Identify the cipher and decode the rotated courier order.',
      method: 'Caesar',
      cipherParam: 7,
      plaintext: 'LEAVE PACKAGE UNDER ARCH',
      contextNote: 'Telemetry header recorded shift offset +07.',
      hints: [
        'Each ciphertext letter was shifted forward by 7 places; subtract 7 to decode.',
        'S - 7 = L, L - 7 = E, H - 7 = A, C - 7 = V, L - 7 = E.',
        'First two words decode to: LEAVE PACKAGE.',
      ],
    },
    stage3: {
      prompt:
        'Determine the drop confirmation token from the decoded order.',
      transmissionFragment:
        'DROP TOKEN: [LAST WORD] + "-" + [LENGTH OF WORD 2]',
      extractionClue:
        'Take the final word of the decoded sentence, a hyphen, and the letter count of the second word (PACKAGE).',
      inputHint: 'WORD-N format',
      acceptedAnswers: ['ARCH-7', 'ARCH 7'],
      explanation:
        'ARCH combined with the 7 letters of PACKAGE produces ARCH-7.',
    },
  }),

  createMission({
    id: 'mission-10',
    missionNumber: 10,
    title: 'Numbers Station Echo',
    codename: 'OP-UVB76',
    difficulty: 'Black Ops',
    sector: 'Eastern Steppe Array',
    briefing:
      'A high-frequency numbers station interrupted its continuous buzzer with a keyed Morse preamble. Transcribe the transmission and extract the callsign.',
    interceptSource: 'HF-SHORTWAVE · 4.625 MHz',
    estimatedMinutes: 6,
    baseScore: 700,
    xpReward: 260,
    stage1: {
      prompt: 'Identify the HF shortwave transition captured in the spectrogram.',
      telemetry: {
        frequencyMhz: 4.625,
        modulation: 'USB Voice/CW Interleave',
        originSector: 'Steppe Array · Channel 4625',
        rawSignalDisplay:
          'BUZZER_SUSPENDED | KEYING_RATE: 18 WPM | TONE: 1020Hz',
        waveformBars: [45, 45, 45, 12, 92, 12, 92, 92, 92, 12, 92, 12, 12, 92, 92],
        noiseFloorDb: -84,
        transmissionTimestamp: '02:40:19 UTC',
      },
      options: [
        {
          id: 'buzzer-break-cw',
          label: 'Marker Tone Suspension + CW Keying',
          description: 'Steady baseline carrier drops out right before 18 WPM Morse pulses.',
        },
        {
          id: 'ionosonde-sweep',
          label: 'Vertical Ionosonde Sounder',
          description: 'Continuous frequency sweep from 1MHz to 30MHz.',
        },
        {
          id: 'dsss-gps',
          label: 'Direct-Sequence Spread Spectrum',
          description: 'Signal buried completely below the thermal noise floor.',
        },
        {
          id: 'fm-rds',
          label: '57kHz Broadcast RDS Subcarrier',
          description: 'VHF station metadata sideband.',
        },
      ],
      correctOptionId: 'buzzer-break-cw',
      explanation:
        'The flat 45-level baseline drops cleanly into gated 92-level pulses at 18 WPM.',
    },
    stage2: {
      prompt: 'Select the encoding format and transcribe the Morse burst.',
      method: 'Morse',
      plaintext: 'AGENT ZERO ACTIVE',
      contextNote: 'Standard International Morse with / word dividers.',
      hints: [
        'Each space separates a letter; each / separates a word.',
        '.- = A, --. = G, . = E, -. = N, - = T.',
        'The middle word is a 4-letter word meaning nothing/nil.',
      ],
    },
    stage3: {
      prompt:
        'Derive the activation hash required by the Steppe listening post.',
      transmissionFragment:
        'HASH: [FIRST WORD] + " " + [NUMERIC VALUE OF MIDDLE WORD]',
      extractionClue:
        'Pair the first word with the digit representing ZERO.',
      inputHint: 'WORD N format',
      acceptedAnswers: ['AGENT 0', 'AGENT0'],
      explanation:
        'AGENT paired with the digit 0 yields AGENT 0.',
    },
  }),

  createMission({
    id: 'mission-11',
    missionNumber: 11,
    title: 'Silicon Sabotage',
    codename: 'OP-FOUNDRY',
    difficulty: 'Black Ops',
    sector: 'Hsinchu Cleanroom 4',
    briefing:
      'Side-channel electromagnetic probes picked up a covert exfiltration signal modulated onto power-rail harmonics. Break the keyed substitution cipher.',
    interceptSource: 'TEMPEST-EM · 312.40 MHz',
    estimatedMinutes: 8,
    baseScore: 700,
    xpReward: 290,
    stage1: {
      prompt:
        'Determine the side-channel leakage mechanism from the EM probe trace.',
      telemetry: {
        frequencyMhz: 312.4,
        modulation: 'EM Power-Rail Harmonic',
        originSector: 'Foundry Cleanroom 4',
        rawSignalDisplay:
          'CLK_HARMONIC: 312.4MHz | IOC: 0.068 | KEY_SEED: PRISM',
        waveformBars: [28, 64, 71, 59, 84, 39, 77, 62, 86, 48, 73, 54, 81, 41, 29],
        noiseFloorDb: -90,
        transmissionTimestamp: '09:11:44 UTC',
      },
      options: [
        {
          id: 'tempest-harmonic',
          label: 'TEMPEST Clock-Harmonic Side Channel',
          description: 'Structured data envelope riding a 312.4MHz CPU clock harmonic.',
        },
        {
          id: 'esd-spark',
          label: 'Electrostatic Discharge Event',
          description: 'Single microsecond impulse with immediate exponential decay.',
        },
        {
          id: 'thermal-noise',
          label: 'Uncorrelated Thermal Floor',
          description: 'Flat low-amplitude random noise without harmonic peaks.',
        },
        {
          id: 'radar-altimeter',
          label: '4.3GHz Aircraft Altimeter',
          description: 'FMCW ground-reflection ramp.',
        },
      ],
      correctOptionId: 'tempest-harmonic',
      explanation:
        'Modulated data envelopes synchronized to a 312.4MHz clock harmonic indicate TEMPEST side-channel leakage.',
    },
    stage2: {
      prompt: 'Identify the cipher and decrypt the cleanroom exfiltration.',
      method: 'Substitution',
      cipherParam: 'PRISM',
      plaintext: 'MASK FLAW DETECTED',
      contextNote: 'Keyed alphabet begins with 5-letter optics keyword PRISM.',
      hints: [
        'Use a keyed substitution alphabet starting with PRISM followed by remaining unused letters.',
        'Plain A-Z -> Cipher P R I S M A B C D E F G H J K L N O Q T U V W X Y Z.',
        'First two words decode to: MASK FLAW.',
      ],
    },
    stage3: {
      prompt:
        'Submit the cleanroom incident classification tag.',
      transmissionFragment:
        'INCIDENT TAG: [WORD 1] + "-" + [WORD 2]',
      extractionClue:
        'Join the first two decoded words with a hyphen.',
      inputHint: 'XXXX-XXXX format',
      acceptedAnswers: ['MASK-FLAW', 'MASK FLAW'],
      explanation:
        'Joining MASK and FLAW yields the incident tag MASK-FLAW.',
    },
  }),

  createMission({
    id: 'mission-12',
    missionNumber: 12,
    title: 'Iron Curtain Frequency',
    codename: 'OP-BASTION',
    difficulty: 'Standard',
    sector: 'Baltic Listening Post',
    briefing:
      'A directional loop antenna isolated a short-burst backwards shift message from a patrol trawler. Reverse the shift to uncover the patrol order.',
    interceptSource: 'BALTIC-DF-05 · 7.115 MHz',
    estimatedMinutes: 5,
    baseScore: 400,
    xpReward: 160,
    stage1: {
      prompt: 'Examine the direction-finding telemetry and classify the burst.',
      telemetry: {
        frequencyMhz: 7.115,
        modulation: 'LSB Narrowband Burst',
        originSector: 'Baltic Sector 5 · Bearing 042°',
        rawSignalDisplay:
          'BEARING: 042 DEG | SHIFT_OFFSET: -05 (DECODE +05) | SNR: +18dB',
        waveformBars: [20, 78, 82, 76, 84, 79, 81, 75, 83, 77, 80, 74, 22, 18, 16],
        noiseFloorDb: -88,
        transmissionTimestamp: '12:04:31 UTC',
      },
      options: [
        {
          id: 'lsb-directional',
          label: 'Directional Lower-Sideband Burst',
          description: 'Sustained +18dB SNR packet localized along a 042° bearing.',
        },
        {
          id: 'spread-noise',
          label: 'Diffuse Multi-Azimuth Noise',
          description: 'Omnidirectional interference with no measurable bearing null.',
        },
        {
          id: 'pager-pocsag',
          label: '152MHz POCSAG Pager Trunk',
          description: 'VHF FSK hospital dispatch stream.',
        },
        {
          id: 'meteor-ping',
          label: 'Meteor-Trail Ionization Ping',
          description: 'Sub-second VHF reflection decaying exponentially.',
        },
      ],
      correctOptionId: 'lsb-directional',
      explanation:
        'A sharp 042° null with +18dB SNR in the 7MHz band marks a directional LSB burst.',
    },
    stage2: {
      prompt: 'Identify the cipher and shift the characters back to plaintext.',
      method: 'Caesar',
      cipherParam: 21,
      plaintext: 'HOLD PORT GATE',
      contextNote: 'Message was shifted backward by 5 (-05, equivalent to +21).',
      hints: [
        'This is a Caesar cipher shifted backward by 5 (so add +5 to every ciphertext letter to decode).',
        'C + 5 = H, J + 5 = O, G + 5 = L, Y + 5 = D.',
        'The three words are 4, 4, and 4 letters long.',
      ],
    },
    stage3: {
      prompt:
        'Formulate the Baltic checkpoint confirmation code.',
      transmissionFragment:
        'CHECKPOINT: [WORD 2] + " " + [WORD 3] + " 05"',
      extractionClue:
        'Combine the second and third decoded words followed by 05.',
      inputHint: 'WORD WORD 05',
      acceptedAnswers: ['PORT GATE 05', 'PORT GATE05'],
      explanation:
        'PORT GATE combined with sector 05 gives PORT GATE 05.',
    },
  }),

  createMission({
    id: 'mission-13',
    missionNumber: 13,
    title: 'Phantom Satellite Link',
    codename: 'OP-ZENITH',
    difficulty: 'Classified',
    sector: 'Geosynchronous Slot 74W',
    briefing:
      'A rogue transponder on a commercial Ku-band bird is mirroring telemetry in Atbash. Lock onto the transponder signature and recover the target.',
    interceptSource: 'KU-TRANS-74W · 11.92 GHz',
    estimatedMinutes: 6,
    baseScore: 550,
    xpReward: 225,
    stage1: {
      prompt:
        'Analyze the Ku-band transponder spectrogram to identify the rogue sub-carrier.',
      telemetry: {
        frequencyMhz: 11920.0,
        modulation: 'Sub-Carrier BPSK Ghost',
        originSector: 'GEO Slot 74W · Beam East',
        rawSignalDisplay:
          'GUARD_BAND_CARRIER | POLARITY: INVERTED | SYMMETRY: ALPHABET_MIRROR',
        waveformBars: [18, 19, 18, 22, 88, 91, 88, 22, 18, 19, 18, 17, 18, 19, 17],
        noiseFloorDb: -92,
        transmissionTimestamp: '17:50:11 UTC',
      },
      options: [
        {
          id: 'guardband-subcarrier',
          label: 'Guard-Band Piggyback Sub-Carrier',
          description: 'Narrow unauthorized signal tucked inside the transponder guard band.',
        },
        {
          id: 'rain-fade',
          label: 'Tropospheric Rain Attenuation',
          description: 'Broadband signal drop caused by heavy precipitation.',
        },
        {
          id: 'solar-transit',
          label: 'Equinox Solar Outage Noise',
          description: 'Massive broadband noise spike spanning the entire Ku downlink.',
        },
        {
          id: 'terrestrial-5g',
          label: 'Sub-6GHz Cellular Beam',
          description: 'Wideband TDD frame outside the 11.92GHz Ku band.',
        },
      ],
      correctOptionId: 'guardband-subcarrier',
      explanation:
        'A sharp narrowband spike centered inside an otherwise flat guard band indicates a rogue piggyback sub-carrier.',
    },
    stage2: {
      prompt: 'Identify the cipher method and decode the transponder burst.',
      method: 'Atbash',
      plaintext: 'TARGET SIGNAL LOCKED',
      contextNote: 'Alphabet mirror polarity detected.',
      hints: [
        'Use the Atbash mirror alphabet (A<->Z, B<->Y, ..., M<->N).',
        'G->T, Z->A, I->R, T->G, V->E, G->T gives TARGET.',
        'The middle word is SIGNAL.',
      ],
    },
    stage3: {
      prompt:
        'Confirm the transponder lock code to complete the intercept.',
      transmissionFragment:
        'LOCK CODE: [WORD 1] + "-" + [WORD 3]',
      extractionClue:
        'Join the first and third words of the decoded message with a hyphen.',
      inputHint: 'WORD-WORD format',
      acceptedAnswers: ['TARGET-LOCKED', 'TARGET LOCKED'],
      explanation:
        'Combining TARGET and LOCKED yields TARGET-LOCKED.',
    },
  }),

  createMission({
    id: 'mission-14',
    missionNumber: 14,
    title: 'Zero-Day Whisper',
    codename: 'OP-CHIMERA',
    difficulty: 'Black Ops',
    sector: 'Shadow Backbone · Node X',
    briefing:
      'Threat intelligence flagged an unknown payload staging on a dark-fiber hub. Identify the covert channel, decode the binary command, and extract the kill-switch.',
    interceptSource: 'DARK-FIBER-X · 1550 nm',
    estimatedMinutes: 7,
    baseScore: 700,
    xpReward: 300,
    stage1: {
      prompt: 'Evaluate the optical tap histogram to classify the covert channel.',
      telemetry: {
        frequencyMhz: 193400.0,
        modulation: 'Inter-Packet Timing Binary',
        originSector: 'Shadow Hub X · Core',
        rawSignalDisplay:
          'TIMING_JITTER: 0ms/10ms BINARY | FRAME: 8-BIT OCTET | ENTROPY: STRUCTURED',
        waveformBars: [12, 92, 12, 92, 92, 92, 12, 12, 92, 12, 92, 12, 92, 92, 12],
        noiseFloorDb: -99,
        transmissionTimestamp: '21:15:08 UTC',
      },
      options: [
        {
          id: 'timing-covert',
          label: 'Binary Inter-Packet Timing Covert Channel',
          description: 'Discrete 0ms/10ms packet spacing encoding 8-bit binary octets.',
        },
        {
          id: 'fiber-bend',
          label: 'Macro-Bend Optical Attenuation',
          description: 'Uniform steady loss in dB across all optical wavelengths.',
        },
        {
          id: 'clock-jitter',
          label: 'Random PLL Phase Wander',
          description: 'Continuous Gaussian jitter centered around zero.',
        },
        {
          id: 'optical-echo',
          label: 'OTDR Backscatter Reflection',
          description: 'Decaying Fresnel reflection spikes along fiber distance.',
        },
      ],
      correctOptionId: 'timing-covert',
      explanation:
        'Bimodal 0ms/10ms packet spacing grouped into 8-bit octets is a classic binary timing covert channel.',
    },
    stage2: {
      prompt: 'Identify the encoding and decode the binary kill-switch command.',
      method: 'Binary',
      plaintext: 'PURGE CORE',
      contextNote: 'Standard 8-bit ASCII octets.',
      hints: [
        'Each 8-bit binary chunk is one ASCII character.',
        '01010000=P, 01010101=U, 01010010=R, 01000111=G, 01000101=E.',
        'The second word has 4 letters starting with C.',
      ],
    },
    stage3: {
      prompt:
        'Derive the final neutralization signature from the decoded command.',
      transmissionFragment:
        'NEUTRALIZE: [REVERSE WORD 1] + " " + [WORD 2]',
      extractionClue:
        'Spell the first word backwards, followed by a space and the second word unchanged.',
      inputHint: 'Reversed word 1 + word 2',
      acceptedAnswers: ['EGRUP CORE'],
      explanation:
        'Reversing PURGE to EGRUP and keeping CORE produces EGRUP CORE.',
    },
  }),

  createMission({
    id: 'mission-15',
    missionNumber: 15,
    title: 'Alpine Repeater Breach',
    codename: 'OP-SUMMIT',
    difficulty: 'Classified',
    sector: 'Mont Blanc Relay',
    briefing:
      'High-altitude emergency repeaters relayed an anomalous Morse sequence during an avalanche blackout. Confirm the relay modulation and extract the evacuation ridge.',
    interceptSource: 'ALP-RPT-15 · 145.60 MHz',
    estimatedMinutes: 5,
    baseScore: 550,
    xpReward: 210,
    stage1: {
      prompt: 'Classify the alpine repeater squelch capture.',
      telemetry: {
        frequencyMhz: 145.6,
        modulation: 'MCW Modulated Tone Burst',
        originSector: 'Mont Blanc · Ridge 15',
        rawSignalDisplay:
          'SUBTONE: 103.5Hz CTCSS | CW_TONE: 700Hz | GAP_RATIO: 1:3:7',
        waveformBars: [15, 88, 15, 88, 88, 88, 15, 15, 88, 15, 88, 15, 88, 88, 15],
        noiseFloorDb: -91,
        transmissionTimestamp: '06:30:45 UTC',
      },
      options: [
        {
          id: 'mcw-repeater',
          label: 'CTCSS-Gated Modulated CW Tone',
          description: '700Hz dot/dash pulses riding a 103.5Hz repeater access carrier.',
        },
        {
          id: 'wind-static',
          label: 'Precipitation Static Discharge',
          description: 'Random crackling noise from charged snow particles on the antenna.',
        },
        {
          id: 'aprs-burst',
          label: '1200bps AFSK Packet Burst',
          description: 'Dense continuous Bell 202 modem chirp lasting 400ms.',
        },
        {
          id: 'radar-weather',
          label: 'C-Band Doppler Precipitation Scan',
          description: '5.6GHz pulsed weather radar sweep.',
        },
      ],
      correctOptionId: 'mcw-repeater',
      explanation:
        'A 103.5Hz CTCSS sub-tone gating 700Hz pulses at 1:3:7 ratio identifies an MCW Morse relay.',
    },
    stage2: {
      prompt: 'Identify the code format and transcribe the evacuation order.',
      method: 'Morse',
      plaintext: 'RIDGE ALPHA CLEAR',
      contextNote: 'Slash separates words.',
      hints: [
        'International Morse Code with / separating the three words.',
        '.-. = R, .. = I, -.. = D, --. = G, . = E.',
        'The second word is the NATO phonetic letter A.',
      ],
    },
    stage3: {
      prompt: 'Submit the summit beacon confirmation token.',
      transmissionFragment:
        'BEACON TOKEN: [WORD 2] + "-" + [WORD 3]',
      extractionClue:
        'Combine the second and third decoded words with a hyphen.',
      inputHint: 'WORD-WORD format',
      acceptedAnswers: ['ALPHA-CLEAR', 'ALPHA CLEAR'],
      explanation:
        'ALPHA and CLEAR form the confirmation token ALPHA-CLEAR.',
    },
  }),

  createMission({
    id: 'mission-16',
    missionNumber: 16,
    title: 'Eclipse Key Exchange',
    codename: 'OP-UMBRA',
    difficulty: 'Black Ops',
    sector: 'Atacama Dish Array',
    briefing:
      'Deep-space array receivers intercepted an unauthorized terrestrial bounce masked with a keyed substitution table. Break the cipher and verify the fallback vector.',
    interceptSource: 'ALMA-AUX-16 · 8.42 GHz',
    estimatedMinutes: 8,
    baseScore: 700,
    xpReward: 310,
    stage1: {
      prompt: 'Determine the terrestrial bounce signature from the array readout.',
      telemetry: {
        frequencyMhz: 8420.0,
        modulation: 'X-Band Moonbounce Bounce',
        originSector: 'Atacama Array · Dish 16',
        rawSignalDisplay:
          'DELAY: 2.56s EME ROUND-TRIP | IOC: 0.065 | KEY_SEED: VORTEX',
        waveformBars: [18, 22, 19, 86, 74, 82, 68, 79, 64, 77, 19, 18, 17, 18, 16],
        noiseFloorDb: -104,
        transmissionTimestamp: '04:09:27 UTC',
      },
      options: [
        {
          id: 'eme-bounce',
          label: 'X-Band Earth-Moon-Earth Relay',
          description: '2.56s round-trip echo carrying structured monoalphabetic text.',
        },
        {
          id: 'pulsar-tick',
          label: 'Millisecond Radio Pulsar',
          description: 'Ultra-regular unmodulated broadband astronomical pulses.',
        },
        {
          id: 'cosmic-cmb',
          label: 'Cosmic Microwave Background',
          description: 'Isotropic 2.7K thermal blackbody spectrum.',
        },
        {
          id: 'rfid-gate',
          label: '13.56MHz Near-Field Tag',
          description: 'Short-range inductive NFC query.',
        },
      ],
      correctOptionId: 'eme-bounce',
      explanation:
        'A 2.56-second propagation delay matches the Earth-Moon-Earth round-trip distance.',
    },
    stage2: {
      prompt: 'Identify the cipher family and decrypt the EME relay.',
      method: 'Substitution',
      cipherParam: 'VORTEX',
      plaintext: 'VECTOR ZERO LOCKED',
      contextNote: 'Keyed alphabet begins with 6-letter keyword VORTEX.',
      hints: [
        'Construct the keyed substitution table starting with V-O-R-T-E-X.',
        'Plain A-Z -> Cipher V O R T E X A B C D F G H I J K L M N P Q S U W Y Z.',
        'The first word is VECTOR.',
      ],
    },
    stage3: {
      prompt: 'Extract the final array alignment key.',
      transmissionFragment:
        'ALIGNMENT: [FIRST 3 LETTERS OF WORD 1] + "-" + [DIGIT OF WORD 2] + "-" + [FIRST 3 LETTERS OF WORD 3]',
      extractionClue:
        'Combine VEC, the digit 0, and LOC separated by hyphens.',
      inputHint: 'XXX-0-XXX format',
      acceptedAnswers: ['VEC-0-LOC', 'VEC 0 LOC'],
      explanation:
        'VEC, 0, and LOC form the final alignment key VEC-0-LOC.',
    },
  }),
];

export function getUtcDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getUtcWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getDailyMissionIndex(utcDate: string): number {
  const [year, month, day] = utcDate.split('-').map(Number);
  const epochDays = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  return ((epochDays % MISSIONS.length) + MISSIONS.length) % MISSIONS.length;
}

export function getDailyMission(utcDate = getUtcDateString()): ServerMission {
  const index = getDailyMissionIndex(utcDate);
  return MISSIONS[index];
}

export function getMissionById(missionId: string): ServerMission | undefined {
  return MISSIONS.find((m) => m.id === missionId);
}

export function toPublicMission(
  mission: ServerMission,
  utcDate: string
): PublicMission {
  return {
    id: mission.id,
    utcDate,
    missionNumber: mission.missionNumber,
    title: mission.title,
    codename: mission.codename,
    difficulty: mission.difficulty,
    sector: mission.sector,
    briefing: mission.briefing,
    interceptSource: mission.interceptSource,
    estimatedMinutes: mission.estimatedMinutes,
    baseScore: mission.baseScore,
    xpReward: mission.xpReward,
    stage1: {
      prompt: mission.stage1.prompt,
      telemetry: mission.stage1.telemetry,
      options: mission.stage1.options,
    },
    stage2: {
      prompt: mission.stage2.prompt,
      interceptedCiphertext: mission.stage2.interceptedCiphertext,
      availableMethods: ALL_METHODS,
      totalHints: mission.stage2.hints.length,
      contextNote: mission.stage2.contextNote,
    },
    stage3: {
      prompt: mission.stage3.prompt,
      transmissionFragment: mission.stage3.transmissionFragment,
      extractionClue: mission.stage3.extractionClue,
      inputHint: mission.stage3.inputHint,
    },
  };
}
