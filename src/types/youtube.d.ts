declare namespace YT {
  interface Player {
    destroy(): void;
    playVideo(): void;
    pauseVideo(): void;
    getPlayerState(): number;
  }

  interface PlayerOptions {
    videoId: string;
    playerVars?: {
      rel?: number;
      autoplay?: number;
      controls?: number;
      modestbranding?: number;
    };
    events?: {
      onReady?: (event: PlayerEvent) => void;
      onStateChange?: (event: OnStateChangeEvent) => void;
      onError?: (event: OnErrorEvent) => void;
    };
  }

  interface PlayerEvent {
    target: Player;
  }

  interface OnStateChangeEvent {
    target: Player;
    data: number;
  }

  interface OnErrorEvent {
    target: Player;
    data: number;
  }

  const PlayerState: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };

  class Player {
    constructor(element: HTMLElement | string, options: PlayerOptions);
  }
}

interface Window {
  YT: typeof YT;
  onYouTubeIframeAPIReady: () => void;
}
