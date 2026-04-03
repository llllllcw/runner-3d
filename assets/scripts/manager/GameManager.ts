import { _decorator, Component, director, sys, EventTarget } from 'cc';
import { GameState, GameConfig } from '../utils/Constants';
import { GameEvent } from '../utils/EventDef';

const { ccclass, property } = _decorator;

/**
 * 全局事件总线
 * 用于各模块间解耦通信
 */
export const eventBus = new EventTarget();

/**
 * GameManager - 游戏状态管理器（单例）
 * 挂载在场景的常驻根节点上，负责：
 * 1. 管理游戏全局状态（菜单、游戏中、暂停、结束）
 * 2. 管理全局数据（分数、金币、速度等）
 * 3. 发起游戏流程事件
 * 4. 管理本地存储（最高分等）
 */
@ccclass('GameManager')
export class GameManager extends Component {

    private static _instance: GameManager | null = null;

    public static get instance(): GameManager {
        return GameManager._instance!;
    }

    // ============ 游戏运行状态 ============
    private _gameState: GameState = GameState.INIT;
    private _score: number = 0;
    private _coins: number = 0;
    private _distance: number = 0;
    private _currentSpeed: number = GameConfig.PLAYER_INIT_SPEED;
    private _difficulty: number = GameConfig.INITIAL_DIFFICULTY;

    // ============ 持久化数据 ============
    private _highScore: number = 0;
    private _totalCoins: number = 0;

    // ============ Getters ============
    public get gameState(): GameState { return this._gameState; }
    public get score(): number { return this._score; }
    public get coins(): number { return this._coins; }
    public get distance(): number { return this._distance; }
    public get currentSpeed(): number { return this._currentSpeed; }
    public get difficulty(): number { return this._difficulty; }
    public get highScore(): number { return this._highScore; }
    public get totalCoins(): number { return this._totalCoins; }
    public get isPlaying(): boolean { return this._gameState === GameState.PLAYING; }

    // ============ 生命周期 ============

    onLoad() {
        if (GameManager._instance && GameManager._instance !== this) {
            this.destroy();
            return;
        }
        GameManager._instance = this;

        // 加载本地存储
        this._loadSaveData();

        // 监听事件
        this._registerEvents();

        // 初始状态：菜单
        this._gameState = GameState.MENU;
    }

    onDestroy() {
        if (GameManager._instance === this) {
            GameManager._instance = null;
        }
        this._unregisterEvents();
    }

    // ============ 游戏流程控制 ============

    /** 开始游戏 */
    public startGame(): void {
        this._resetGameData();
        this._gameState = GameState.PLAYING;
        eventBus.emit(GameEvent.GAME_START);
    }

    /** 暂停游戏 */
    public pauseGame(): void {
        if (this._gameState !== GameState.PLAYING) return;
        this._gameState = GameState.PAUSED;
        director.pause();
        eventBus.emit(GameEvent.GAME_PAUSE);
    }

    /** 恢复游戏 */
    public resumeGame(): void {
        if (this._gameState !== GameState.PAUSED) return;
        this._gameState = GameState.PLAYING;
        director.resume();
        eventBus.emit(GameEvent.GAME_RESUME);
    }

    /** 游戏结束 */
    public gameOver(): void {
        if (this._gameState !== GameState.PLAYING) return;
        this._gameState = GameState.GAME_OVER;

        // 检查最高分
        if (this._score > this._highScore) {
            this._highScore = this._score;
            eventBus.emit(GameEvent.NEW_HIGH_SCORE, this._highScore);
        }

        // 累计金币
        this._totalCoins += this._coins;

        // 保存数据
        this._saveSaveData();

        eventBus.emit(GameEvent.GAME_OVER, {
            score: this._score,
            coins: this._coins,
            distance: this._distance,
            highScore: this._highScore,
        });
    }

    /** 重新开始 */
    public restartGame(): void {
        // 确保引擎恢复运行（可能从暂停状态重启）
        director.resume();
        this._resetGameData();
        this._gameState = GameState.PLAYING;
        eventBus.emit(GameEvent.GAME_RESTART);
    }

    /** 返回主菜单 */
    public backToMenu(): void {
        // 确保引擎恢复运行
        director.resume();
        this._resetGameData();
        this._gameState = GameState.MENU;
        eventBus.emit(GameEvent.BACK_TO_MENU);
    }

    // ============ 数据更新 ============

    /** 每帧更新距离和速度（由外部在 update 中调用） */
    public updateDistance(dt: number): void {
        if (!this.isPlaying) return;

        this._distance += this._currentSpeed * dt;

        // 速度递增
        if (this._currentSpeed < GameConfig.PLAYER_MAX_SPEED) {
            this._currentSpeed += GameConfig.SPEED_INCREMENT * dt;
            this._currentSpeed = Math.min(this._currentSpeed, GameConfig.PLAYER_MAX_SPEED);
        }

        // 难度递增
        this._difficulty = Math.min(
            GameConfig.MAX_DIFFICULTY,
            GameConfig.INITIAL_DIFFICULTY +
            (GameConfig.MAX_DIFFICULTY - GameConfig.INITIAL_DIFFICULTY) *
            (this._distance / GameConfig.MAX_DIFFICULTY_DISTANCE)
        );

        // 计分 = 距离
        this._score = Math.floor(this._distance);

        eventBus.emit(GameEvent.DISTANCE_UPDATE, this._distance);
        eventBus.emit(GameEvent.SCORE_UPDATE, this._score);
    }

    /** 增加金币 */
    public addCoins(amount: number): void {
        this._coins += amount;
        eventBus.emit(GameEvent.COIN_UPDATE, this._coins);
    }

    // ============ 私有方法 ============

    private _resetGameData(): void {
        this._score = 0;
        this._coins = 0;
        this._distance = 0;
        this._currentSpeed = GameConfig.PLAYER_INIT_SPEED;
        this._difficulty = GameConfig.INITIAL_DIFFICULTY;
    }

    private _registerEvents(): void {
        eventBus.on(GameEvent.PLAYER_HIT, this._onPlayerHit, this);
        eventBus.on(GameEvent.COIN_COLLECTED, this._onCoinCollected, this);
    }

    private _unregisterEvents(): void {
        eventBus.off(GameEvent.PLAYER_HIT, this._onPlayerHit, this);
        eventBus.off(GameEvent.COIN_COLLECTED, this._onCoinCollected, this);
    }

    private _onPlayerHit(): void {
        this.gameOver();
    }

    private _onCoinCollected(): void {
        this.addCoins(GameConfig.COIN_VALUE);
    }

    // ============ 本地存储 ============

    private _loadSaveData(): void {
        const data = sys.localStorage.getItem('runner3d_save');
        if (data) {
            try {
                const parsed = JSON.parse(data);
                this._highScore = parsed.highScore || 0;
                this._totalCoins = parsed.totalCoins || 0;
            } catch (e) {
                console.warn('Failed to load save data:', e);
            }
        }
    }

    private _saveSaveData(): void {
        const data = JSON.stringify({
            highScore: this._highScore,
            totalCoins: this._totalCoins,
        });
        sys.localStorage.setItem('runner3d_save', data);
    }
}
