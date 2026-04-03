import { _decorator, Component, Node, Prefab, Vec3 } from 'cc';
import { GameConfig, LaneIndex } from '../utils/Constants';
import { GameEvent } from '../utils/EventDef';
import { GameManager, eventBus } from '../manager/GameManager';
import { PoolManager } from '../manager/PoolManager';

const { ccclass, property } = _decorator;

/**
 * CoinManager - 金币管理器
 * 金币沿 -Z 方向生成
 */
@ccclass('CoinManager')
export class CoinManager extends Component {

    @property(Prefab)
    coinPrefab: Prefab | null = null;

    @property(Node)
    playerNode: Node | null = null;

    @property(Node)
    coinContainer: Node | null = null;

    private _activeCoins: Node[] = [];
    /** 下一排金币的 Z 坐标（负方向） */
    private _nextCoinZ: number = 0;
    private _coinPrefabName: string = '';
    private _spawnChance: number = 0.4;
    private _coinGroupGap: number = 15;
    private _tempPos: Vec3 = new Vec3();

    onLoad() { this._registerEvents(); }
    onDestroy() { this._unregisterEvents(); }

    update(dt: number) {
        if (!GameManager.instance || !GameManager.instance.isPlaying) return;
        if (!this.playerNode) return;

        const playerZ = this.playerNode.position.z;
        this._spawnAhead(playerZ);
        this._recycleBehind(playerZ);
        this._updateCoinRotation(dt);
    }

    public init(): void {
        if (!this.coinPrefab) {
            console.error('CoinManager: coinPrefab is not assigned!');
            return;
        }
        this._coinPrefabName = this.coinPrefab.name;
        PoolManager.instance.registerPrefab(this.coinPrefab, GameConfig.POOL_INIT_SIZE_COIN);
        this._clearAll();
        this._nextCoinZ = -20;
    }

    public reset(): void {
        this._clearAll();
        this._nextCoinZ = -20;
    }

    private _spawnAhead(playerZ: number): void {
        const spawnDistance = GameConfig.ROAD_SPAWN_DISTANCE;
        while (playerZ - this._nextCoinZ < spawnDistance) {
            if (Math.random() < this._spawnChance) {
                this._spawnCoinRow(this._nextCoinZ);
            }
            this._nextCoinZ -= this._coinGroupGap;
        }
    }

    private _recycleBehind(playerZ: number): void {
        const recycleDistance = GameConfig.ROAD_RECYCLE_DISTANCE;
        while (this._activeCoins.length > 0) {
            const coin = this._activeCoins[0];
            if (coin.position.z - playerZ > recycleDistance) {
                this._activeCoins.shift();
                PoolManager.instance.put(this._coinPrefabName, coin);
            } else {
                break;
            }
        }
    }

    private _spawnCoinRow(z: number): void {
        const lanes = [LaneIndex.LEFT, LaneIndex.CENTER, LaneIndex.RIGHT];
        const laneIdx = Math.floor(Math.random() * lanes.length);
        const lane = lanes[laneIdx];
        const x = lane * GameConfig.LANE_WIDTH;

        for (let i = 0; i < GameConfig.COIN_ROW_LENGTH; i++) {
            // 金币沿 -Z 方向排列
            const coinZ = z - i * GameConfig.COIN_SPACING;
            this._spawnOneCoin(x, coinZ);
        }
    }

    private _spawnOneCoin(x: number, z: number): void {
        const container = this.coinContainer || this.node;
        const coin = PoolManager.instance.get(this._coinPrefabName, container);
        if (!coin) return;

        this._tempPos.set(x, GameConfig.COIN_HEIGHT, z);
        coin.setPosition(this._tempPos);
        coin.active = true;
        this._activeCoins.push(coin);
    }

    private _updateCoinRotation(dt: number): void {
        const rotSpeed = GameConfig.COIN_ROTATION_SPEED * dt;
        for (const coin of this._activeCoins) {
            if (!coin.active) continue;
            const euler = coin.eulerAngles;
            coin.setRotationFromEuler(euler.x, euler.y + rotSpeed, euler.z);
        }
    }

    private _clearAll(): void {
        for (const coin of this._activeCoins) {
            PoolManager.instance.put(this._coinPrefabName, coin);
        }
        this._activeCoins = [];
    }

    private _registerEvents(): void {
        eventBus.on(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.on(GameEvent.GAME_RESTART, this._onGameRestart, this);
    }
    private _unregisterEvents(): void {
        eventBus.off(GameEvent.GAME_START, this._onGameStart, this);
        eventBus.off(GameEvent.GAME_RESTART, this._onGameRestart, this);
    }
    private _onGameStart(): void { this.init(); }
    private _onGameRestart(): void { this.reset(); }
}
