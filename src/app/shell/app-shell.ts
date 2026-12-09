import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { OcAvatar } from '@onetrust/onecore/avatar';
import { OcBadge } from '@onetrust/onecore/badge';
import { OcButton } from '@onetrust/onecore/button';
import { OcIcon } from '@onetrust/onecore/icon';
import { OcIconButton } from '@onetrust/onecore/icon-button';
import { OcMenu, OcMenuItem, OcMenuSeparator, OcMenuTrigger } from '@onetrust/onecore/menu';
import { filter } from 'rxjs';
import { CHAT_THREADS } from '../data/chats';
import { SIGNED_IN_USER, TENANT, TENANT_ENTITY } from '../data/meridian';
import { MODULE_LINKS, WORKSPACE_LINKS } from './nav';

// OneTrust application chrome: the dark left navigation and the tenant top bar. OneCore has no
// side nav or app bar, so both are native HTML styled with --oc-* tokens. The sidebar renders in
// OneCore dark mode (data-mode="dark"), so its tokens resolve to their dark values.
@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    OcAvatar,
    OcBadge,
    OcButton,
    OcIcon,
    OcIconButton,
    OcMenu,
    OcMenuItem,
    OcMenuSeparator,
    OcMenuTrigger,
  ],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell {
  protected readonly moduleLinks = MODULE_LINKS;
  protected readonly workspaceLinks = WORKSPACE_LINKS;
  protected readonly chats = CHAT_THREADS;
  protected readonly user = SIGNED_IN_USER;
  protected readonly tenant = TENANT;
  // The organisation shown in the user menu.
  protected readonly entity = TENANT_ENTITY;
  // The tenant top bar is hidden for now (2026-12-09); set to true to bring it back.
  protected readonly showTopBar = false;

  /** Icon-only sidebar, toggled from the header button. */
  protected readonly collapsed = signal(false);
  /** The Chat workspace menu is showing in place of the main menu. */
  protected readonly chatOpen = signal(false);
  /** Setup's sub-pages are listed under it; open on any /setup page. */
  protected readonly setupOpen = signal(false);

  private readonly router = inject(Router);
  private readonly chatButton = viewChild.required<ElementRef<HTMLButtonElement>>('chatButton');
  private readonly backButton = viewChild.required<ElementRef<HTMLButtonElement>>('backButton');

  constructor() {
    // Landing on a chat page (a reload or a deep link) shows the Chat menu, as does any link that
    // passes `state: { chatMenu: true }` (Setup's "Start with privacy agent"). Router state lives in
    // history.state, so the menu also stays open on reload and Back.
    const router = this.router;
    router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        if (/^\/setup(\/|$|\?)/.test(e.urlAfterRedirects)) this.setupOpen.set(true);
        const chatUrl = /^\/chats?(\/|$|\?)/.test(e.urlAfterRedirects);
        if (chatUrl || history.state?.chatMenu) this.chatOpen.set(true);
      });
  }

  // The user menu's Settings item.
  protected openSettings(): void {
    this.router.navigateByUrl('/settings');
  }

  // Focus follows the slide, so keyboard users land in the menu that just appeared.
  // Chat opens its menu and the Chat home page (/chat).
  protected openChat(): void {
    this.chatOpen.set(true);
    this.router.navigateByUrl('/chat');
    setTimeout(() => this.backButton().nativeElement.focus({ preventScroll: true }));
  }

  // Clicking Setup opens its landing page and its sub-menu; clicking it again on the landing page
  // folds the sub-menu away.
  protected toggleSetup(): void {
    const onLanding = /^\/setup\/?(\?|$)/.test(this.router.url);
    this.setupOpen.set(onLanding ? !this.setupOpen() : true);
  }

  protected closeChat(): void {
    this.chatOpen.set(false);
    setTimeout(() => this.chatButton().nativeElement.focus({ preventScroll: true }));
  }
}
