import { findElement } from '../ui/dom';
import { createStatSkeleton } from '../ui/skeleton';
import { fillIconPlaceholders } from './fill-icon-placeholders';
import { findCurrentSite } from './find-current-site';
import { HomeScreen } from './screens/home-screen';
import { TitleScreen } from './screens/title-screen';
import { WelcomeScreen } from './screens/welcome-screen';

export type ScreenName = 'welcome' | 'home' | 'title';

const SCREEN_ORDER: ScreenName[] = ['welcome', 'home', 'title'];
const TOAST_DURATION_MS = 1800;

export class PopupApp {
  popupElement: HTMLElement;
  currentSite: string | null = null;
  welcomeScreen: WelcomeScreen;
  homeScreen: HomeScreen;
  titleScreen: TitleScreen;
  toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    fillIconPlaceholders(document);
    document.querySelectorAll('.stat-skeleton').forEach((skeletonBox) => skeletonBox.append(createStatSkeleton()));

    this.popupElement = findElement(document, '#popup');
    this.welcomeScreen = new WelcomeScreen(this);
    this.homeScreen = new HomeScreen(this);
    this.titleScreen = new TitleScreen(this);
  }

  async start(): Promise<void> {
    this.showScreen('home');
    this.currentSite = await findCurrentSite();
    const homeData = await this.homeScreen.load();
    if (!homeData.hasApiKey) {
      this.showScreen('welcome');
    }
  }

  showScreen(screenName: ScreenName): void {
    const targetIndex = SCREEN_ORDER.indexOf(screenName);
    SCREEN_ORDER.forEach((name, index) => {
      const screen = findElement(document, '#' + name + '-screen');
      if (index < targetIndex) {
        screen.dataset.position = 'left';
      } else if (index > targetIndex) {
        screen.dataset.position = 'right';
      } else {
        screen.dataset.position = 'center';
      }
      screen.inert = index !== targetIndex;
    });
  }

  async openHome(): Promise<void> {
    await this.homeScreen.load();
    this.showScreen('home');
  }

  async openTitle(titleId: string | null): Promise<void> {
    await this.titleScreen.open(titleId);
    this.showScreen('title');
  }

  showToast(text: string): void {
    const toast = findElement(document, '#toast');
    findElement(document, '#toast-text').textContent = text;
    toast.classList.remove('visible');
    void toast.offsetWidth;
    toast.classList.add('visible');
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => toast.classList.remove('visible'), TOAST_DURATION_MS);
  }
}
