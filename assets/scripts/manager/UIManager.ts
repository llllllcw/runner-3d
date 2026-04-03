import { _decorator, Component, Node } from 'cc';
import { GameEvent } from '../utils/EventDef';
import { eventBus } from '../manager/GameManager';

const { ccclass, property } = _decorator;

/**
 * UIManager - UI 管理器（单例）
 * 负责：
 * 1. 管理 UI 面板的显示/隐藏
 * 2. UI 层级管理
 */
@ccclass('UIManager')
export class UIManager extends Component {

    private static _instance: UIManager | null = null;

    public static get instance(): UIManager {
        return UIManager._instance!;
    }

    @property(Node)
    menuPanel: Node | null = null;

    @property(Node)
    gameHUD: Node | null = null;

    @property(Node)
    pausePanel: Node | null = null;

    @property(Node)
    gameOverPanel: Node | null = null;

    onLoad() {
        if (UIManager._instance && UIManager._instance !== this) {
            this.destroy();
            return;
        }
        UIManager._instance = this;

        this._registerEvents();
        // 初始状态：显示菜单
        this._showMenu();
    }

    onDestroy() {
        if (UIManager._instance === this) {
            UIManager._instance = null;
        }
        this._unregisterEvents();
    }

    // ============ 面板控制 ============

    private _showMenu(): void {
        this._setPanel(this.menuPanel, true);
        this._setPanel(this.gameHUD, false);
        this._setPanel(this.pausePanel, false);
        this._setPanel(this.gameOverPanel, false);
    }

    private _showGameHUD(): void {
        this._setPanel(this.menuPanel, false);
        this._setPanel(this.gameHUD, true);
        this._setPanel(this.pausePanel, false);
        this._setPanel(this.gameOverPanel, false);
    }

    private _showPause(): void {
        this._setPanel(this.pausePanel, true);
    }

    private _hidePause(): void {
        this._setPanel(this.pausePanel, false);
    }

    private _showGameOver(): void {
        this._setPanel(this.gameHUD, false);
        this._setPanel(this.gameOverPanel, true);
    }

    private _setPanel(panel: Node | null, active: boolean): void {
        if (panel) {
            panel.active = active;
        }
    }

    // ============ 事件 ============

    private _registerEvents(): void {
        eventBus.on(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.on(GameEvent.GAME_PAUSE, this._onGamePause, this);
        eventBus.on(GameEvent.GAME_RESUME, this._onGameResume, this);
        eventBus.on(GameEvent.GAME_OVER, this._onGameOver, this);
        eventBus.on(GameEvent.GAME_RESTART, this._onGameRestart, this);
        eventBus.on(GameEvent.BACK_TO_MENU, this._onBackToMenu, this);
    }

    private _unregisterEvents(): void {
        eventBus.off(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.off(GameEvent.GAME_PAUSE, this._onGamePause, this);
        eventBus.off(GameEvent.GAME_RESUME, this._onGameResume, this);
        eventBus.off(GameEvent.GAME_OVER, this._onGameOver, this);
        eventBus.off(GameEvent.GAME_RESTART, this._onGameRestart, this);
        eventBus.off(GameEvent.BACK_TO_MENU, this._onBackToMenu, this);
    }

    private _onGameStart(): void {
        this._showGameHUD();
    }

    private _onGamePause(): void {
        this._showPause();
    }

    private _onGameResume(): void {
        this._hidePause();
    }

    private _onGameOver(): void {
        this._showGameOver();
    }

    private _onGameRestart(): void {
        this._showGameHUD();
    }

    private _onBackToMenu(): void {
        this._showMenu();
    }
}
