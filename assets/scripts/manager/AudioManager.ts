import { _decorator, Component, AudioClip, AudioSource } from 'cc';
import { GameEvent } from '../utils/EventDef';
import { eventBus } from '../manager/GameManager';

const { ccclass, property } = _decorator;

/**
 * AudioManager - 音频管理器（单例）
 * 负责：
 * 1. 背景音乐播放/暂停/恢复
 * 2. 音效播放（金币、跳跃、碰撞等）
 * 3. 音量控制
 */
@ccclass('AudioManager')
export class AudioManager extends Component {

    private static _instance: AudioManager | null = null;

    public static get instance(): AudioManager {
        return AudioManager._instance!;
    }

    // ============ 音频资源 ============
    @property(AudioClip)
    bgm: AudioClip | null = null;

    @property(AudioClip)
    sfxCoin: AudioClip | null = null;

    @property(AudioClip)
    sfxJump: AudioClip | null = null;

    @property(AudioClip)
    sfxSlide: AudioClip | null = null;

    @property(AudioClip)
    sfxHit: AudioClip | null = null;

    @property(AudioClip)
    sfxGameOver: AudioClip | null = null;

    // ============ 音频源 ============
    private _bgmSource: AudioSource | null = null;
    private _sfxSource: AudioSource | null = null;

    // ============ 音量设置 ============
    @property({ range: [0, 1, 0.1] })
    bgmVolume: number = 0.5;

    @property({ range: [0, 1, 0.1] })
    sfxVolume: number = 0.8;

    private _isMuted: boolean = false;

    onLoad() {
        if (AudioManager._instance && AudioManager._instance !== this) {
            this.destroy();
            return;
        }
        AudioManager._instance = this;

        this._setupAudioSources();
        this._registerEvents();
    }

    onDestroy() {
        if (AudioManager._instance === this) {
            AudioManager._instance = null;
        }
        this._unregisterEvents();
    }

    // ============ 公共方法 ============

    /** 播放背景音乐 */
    public playBGM(): void {
        if (!this._bgmSource || !this.bgm) return;
        this._bgmSource.clip = this.bgm;
        this._bgmSource.loop = true;
        this._bgmSource.volume = this._isMuted ? 0 : this.bgmVolume;
        this._bgmSource.play();
    }

    /** 停止背景音乐 */
    public stopBGM(): void {
        if (!this._bgmSource) return;
        this._bgmSource.stop();
    }

    /** 暂停背景音乐 */
    public pauseBGM(): void {
        if (!this._bgmSource) return;
        this._bgmSource.pause();
    }

    /** 恢复背景音乐 */
    public resumeBGM(): void {
        if (!this._bgmSource) return;
        this._bgmSource.play();
    }

    /** 播放音效 */
    public playSFX(clip: AudioClip | null): void {
        if (!this._sfxSource || !clip || this._isMuted) return;
        this._sfxSource.playOneShot(clip, this.sfxVolume);
    }

    /** 切换静音 */
    public toggleMute(): boolean {
        this._isMuted = !this._isMuted;
        if (this._bgmSource) {
            this._bgmSource.volume = this._isMuted ? 0 : this.bgmVolume;
        }
        return this._isMuted;
    }

    /** 设置背景音乐音量 */
    public setBGMVolume(volume: number): void {
        this.bgmVolume = Math.max(0, Math.min(1, volume));
        if (this._bgmSource && !this._isMuted) {
            this._bgmSource.volume = this.bgmVolume;
        }
    }

    /** 设置音效音量 */
    public setSFXVolume(volume: number): void {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
    }

    // ============ 私有方法 ============

    private _setupAudioSources(): void {
        // 获取或添加两个 AudioSource（一个 BGM，一个 SFX）
        const sources = this.getComponents(AudioSource);
        if (sources.length >= 2) {
            this._bgmSource = sources[0];
            this._sfxSource = sources[1];
        } else {
            this._bgmSource = this.addComponent(AudioSource)!;
            this._sfxSource = this.addComponent(AudioSource)!;
        }
    }

    private _registerEvents(): void {
        eventBus.on(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.on(GameEvent.GAME_PAUSE, this._onGamePause, this);
        eventBus.on(GameEvent.GAME_RESUME, this._onGameResume, this);
        eventBus.on(GameEvent.GAME_OVER, this._onGameOver, this);
        eventBus.on(GameEvent.PLAYER_JUMP, this._onPlayerJump, this);
        eventBus.on(GameEvent.PLAYER_SLIDE, this._onPlayerSlide, this);
        eventBus.on(GameEvent.PLAYER_HIT, this._onPlayerHit, this);
        eventBus.on(GameEvent.COIN_COLLECTED, this._onCoinCollected, this);
    }

    private _unregisterEvents(): void {
        eventBus.off(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.off(GameEvent.GAME_PAUSE, this._onGamePause, this);
        eventBus.off(GameEvent.GAME_RESUME, this._onGameResume, this);
        eventBus.off(GameEvent.GAME_OVER, this._onGameOver, this);
        eventBus.off(GameEvent.PLAYER_JUMP, this._onPlayerJump, this);
        eventBus.off(GameEvent.PLAYER_SLIDE, this._onPlayerSlide, this);
        eventBus.off(GameEvent.PLAYER_HIT, this._onPlayerHit, this);
        eventBus.off(GameEvent.COIN_COLLECTED, this._onCoinCollected, this);
    }

    private _onGameStart(): void {
        this.playBGM();
    }

    private _onGamePause(): void {
        this.pauseBGM();
    }

    private _onGameResume(): void {
        this.resumeBGM();
    }

    private _onGameOver(): void {
        this.stopBGM();
        this.playSFX(this.sfxGameOver);
    }

    private _onPlayerJump(): void {
        this.playSFX(this.sfxJump);
    }

    private _onPlayerSlide(): void {
        this.playSFX(this.sfxSlide);
    }

    private _onPlayerHit(): void {
        this.playSFX(this.sfxHit);
    }

    private _onCoinCollected(): void {
        this.playSFX(this.sfxCoin);
    }
}
