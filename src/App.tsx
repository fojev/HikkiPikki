import { ScrollVideoHero } from './components/ScrollVideoHero';
import { ShowcaseSections } from './components/ShowcaseSections';

export function App() {
  return (
    <main id="top">
      <ScrollVideoHero
        videoSrc="/videos/hero-animation-optimized.mp4"
        fallbackVideoSrc="/videos/hero-animation.mp4"
      />

      <ShowcaseSections />
    </main>
  );
}

export default App;
