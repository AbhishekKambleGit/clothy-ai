import React from 'react';
import { Sparkles, ScanLine, Camera, Shirt, WandSparkles, Palette, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import { useStudioStore } from '../../store/useStudioStore';
import { SKIN_TONE_CATALOG } from '../../utils/biometricStylist';
import { Button, StatusBadge } from '../../components/ui/Primitives';
import { FashionGarment } from '../../components/ui/FashionGarment';
import { StaggerReveal } from '../../components/animations/MotionPrimitives';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { getCurrentStore, mode } = useAppConfigStore();
  const { biometricProfile } = useStudioStore();
  const currentStore = getCurrentStore();

  return (
    <div className="landing-page space-y-16 pb-12">
      {/* Editorial Hero */}
      <section className="fashion-hero grid items-center gap-10 p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
        <StaggerReveal index={0} className="space-y-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge
              status={mode === 'demo' ? 'demo' : 'live'}
              label={mode === 'demo' ? 'Demo Mode Active' : 'Live Store Studio'}
            />
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A85238]">
              {currentStore.name} • {currentStore.city}
            </span>
          </div>

          <p className="editorial-eyebrow"><Sparkles size={15} /> A Digital Fashion Studio Powered by AI.</p>
          <h1 className="hero-title">Your style.<br />Your story.<br /><em>Beautifully fitted.</em></h1>

          <p className="typo-body hero-description">
            Discover pieces that feel like you. Explore {currentStore.name}’s collection,
            find your personal color harmony, and bring your next look to life with a virtual try-on.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button
              size="lg"
              variant="primary"
              data-testid="hero-start-tryon-cta"
              onClick={() => navigate('/studio/upload')}
            >
              Start Your Virtual Try-On
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                const el = document.getElementById('how-it-works-section');
                el?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
              }}
            >
              Explore How It Works
            </Button>
          </div>

          <dl className="grid grid-cols-3 gap-4 border-t border-[#EAE1D7] pt-6 text-xs">
            <div>
              <dt className="typo-label">Catalog Scope</dt>
              <dd className="mt-1 font-editorial text-lg font-semibold text-[#40382F]">
                100% Store-Specific
              </dd>
            </div>
            <div>
              <dt className="typo-label">Biometric Match</dt>
              <dd className="mt-1 font-editorial text-lg font-semibold text-[#40382F]">
                Skin Tone + Frame
              </dd>
            </div>
            <div>
              <dt className="typo-label">Calibrated Size</dt>
              <dd className="mt-1 font-editorial text-lg font-semibold text-[#A85238] tabular-nums">
                Size {biometricProfile.recommendedSize}
              </dd>
            </div>
          </dl>
        </StaggerReveal>

        <StaggerReveal index={1} className="fashion-composition">
          <div className="composition-orbit" aria-hidden="true" />
          <div className="collection-label"><span>THE CLOTHY EDIT</span><span>Made for your everyday.</span></div>
          <div className="editorial-garment garment-sage">
            <span className="garment-tag">THE EVERYDAY ESSENTIAL</span>
            <FashionGarment color="#B4C2A5" label="Sage linen shirt illustration" />
            <div className="garment-caption"><span>The linen edit</span><small>Natural texture. Effortless style.</small></div>
          </div>
          <div className="editorial-garment garment-peach">
            <span className="garment-tag">A SOFTER STATEMENT</span>
            <FashionGarment color="#E8B69D" label="Peach cotton shirt illustration" />
            <div className="garment-caption"><span>Warm intentions</span><small>Your new favorite color.</small></div>
          </div>
          <div className="style-note"><Sparkles size={20} /><div>Style, in harmony.<small>Thoughtfully matched to you</small></div></div>
          <div className="palette-note" aria-label="Sage, peach and ivory color palette"><i /><i /><i /><span>Your palette, reimagined</span></div>
        </StaggerReveal>
      </section>

      <div className="studio-values"><span><Shirt size={19} /> Your store. Your discoveries.</span><span><Palette size={19} /> Colors that complement you</span><span><ScanLine size={19} /> A fitting room, reimagined</span></div>
      {/* Complexion & Proportion Harmony Overview */}
      <section className="studio-surface-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#EAE1D7] pb-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A85238]">
              THE ART OF PERSONAL STYLE
            </p>
            <h2 className="typo-section-heading mt-1">
              Find your color story.
            </h2>
          </div>
          <p className="typo-secondary max-w-md text-xs">
            Every uploaded portrait is analyzed for skin undertone harmony and torso-to-shoulder
            proportions to recommend the right weave, colorway, and size.
          </p>
        </div>

        <div className="mt-6 grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {SKIN_TONE_CATALOG.map((tone) => (
            <div
              key={tone.id}
              className="flex flex-col justify-between rounded-[6px] border border-[#EAE1D7] bg-[#F5F0E9]/60 p-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-5 w-5 shrink-0 rounded-full border border-[#40382F]/20"
                    style={{ backgroundColor: tone.swatchHex }}
                  />
                  <span className="text-xs font-semibold text-[#40382F]">
                    {tone.label.split('/')[0]}
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-[#A85238]">
                  Undertone: {tone.undertone}
                </p>
                <p className="text-xs leading-relaxed text-[#756B61]">{tone.stylingSummary}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5-Stage Workflow */}
      <section id="how-it-works-section" className="space-y-6">
        <div className="border-b border-[#EAE1D7] pb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A85238]">
            YOUR NEXT LOOK STARTS HERE
          </p>
          <h2 className="typo-section-heading mt-1">
            A few simple steps. A whole new perspective.
          </h2>
        </div>

        <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              step: '01',
              title: 'Upload Photograph',
              desc: 'Select or capture a front-facing upper or full-body portrait in JPEG, PNG, or WEBP.',
            },
            {
              step: '02',
              title: 'AI Vision Validation',
              desc: 'Verifies posture and automatically detects skin tone, height, and weight from the image.',
            },
            {
              step: '03',
              title: 'Match Store Catalog',
              desc: 'Searches only the active retail store’s real inventory for complexion and fit harmony.',
            },
            {
              step: '04',
              title: 'Curated Top 3 Matches',
              desc: 'Ranks the top three in-stock garments with fabric weave, drape, and size metadata.',
            },
            {
              step: '05',
              title: 'Direct Virtual Try-On',
              desc: 'Synthesizes and displays your virtual try-on preview with an accessible Before/After slider.',
            },
          ].map((item, index) => (
            <div
              key={item.step}
              className="studio-surface-card workflow-card flex flex-col justify-between p-5"
            >
              <div className="space-y-2">
                <span className="font-mono-code text-xs font-bold text-[#A85238]">
                  {React.createElement([Camera, ScanLine, Shirt, Sparkles, WandSparkles][index], { size: 24, strokeWidth: 1.5 })}
                </span>
                <h3 className="typo-card-heading">{item.title}</h3>
                <p className="typo-secondary text-xs">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Honest System Behavior */}
      <section className="studio-surface-muted p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A85238]">
              <ShieldCheck size={18} className="inline mr-2" /> YOUR STYLE. YOUR PRIVACY.
            </p>
            <h3 className="typo-section-heading">
              A little confidence goes a long way.
            </h3>
            <p className="typo-secondary max-w-3xl text-xs">
              Your photograph is processed strictly for session validation (`POST /api/images/analyze-image`),
              store catalog matching (`POST /api/products/recommendations`), and virtual try-on
              synthesis (`POST /api/tryons`). Generated try-on images are visual styling previews and
              do not guarantee exact physical tailoring fit.
            </p>
          </div>
          <div className="shrink-0">
            <Button variant="primary" onClick={() => navigate('/studio/upload')}>
              Enter Upload Studio
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};
