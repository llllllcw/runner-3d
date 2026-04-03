import { _decorator, Component, Node, Prefab, Vec3 } from 'cc';
import { GameConfig } from '../utils/Constants';
import { GameEvent } from '../utils/EventDef';
import { GameManager, eventBus } from '../manager/GameManager';
import { PoolManager } from '../manager/PoolManager';

const { ccclass, property } = _decorator;

/**
 * RoadManager - 道路管理器
 * 道路沿 -Z 方向延伸（角色前进方向）
 */
@ccclass('RoadManager')
export class RoadManager extends Component {

    @property(Prefab)
    roadPrefab: Prefab | null = null;

    @property(Node)
    playerNode: Node | null = null;

    @property(Node)
    roadContainer: Node | null = null;

    private _activeRoads: Node[] = [];
    /** 下一段道路的 Z 坐标（负方向递减） */
    private _nextRoadZ: number = 0;
    private _roadPrefabName: string = '';
    private _tempPos: Vec3 = new Vec3();

    onLoad() { this._registerEvents(); }
    onDestroy() { this._unregisterEvents(); }

    update(dt: number) {
        if (!GameManager.instance || !GameManager.instance.isPlaying) return;
        if (!this.playerNode) return;

        const playerZ = this.playerNode.position.z;
        this._spawnAhead(playerZ);
        this._recycleBehind(playerZ);
    }

    public init(): void {
        if (!this.roadPrefab) {
            console.error('RoadManager: roadPrefab is not assigned!');
            return;
        }
        this._roadPrefabName = this.roadPrefab.name;
        PoolManager.instance.registerPrefab(this.roadPrefab, GameConfig.POOL_INIT_SIZE_ROAD);
        this._clearAllRoads();
        // 从 Z=0 开始向 -Z 方向生成
        this._nextRoadZ = 0;
        for (let i = 0; i < GameConfig.ROAD_POOL_SIZE; i++) {
            this._spawnOneRoad();
        }
    }

    public reset(): void {
        this._clearAllRoads();
        this._nextRoadZ = 0;
        for (let i = 0; i < GameConfig.ROAD_POOL_SIZE; i++) {
            this._spawnOneRoad();
        }
    }

    /** 角色前方（-Z）生成道路 */
    private _spawnAhead(playerZ: number): void {
        // playerZ 是负数且越来越小，_nextRoadZ 也是负数且越来越小
        // 当 _nextRoadZ 还不够远时继续生成
        while (playerZ - this._nextRoadZ < GameConfig.ROAD_SPAWN_DISTANCE) {
            this._spawnOneRoad();
        }
    }

    /** 角色后方（+Z）回收道路 */
    private _recycleBehind(playerZ: number): void {
        while (this._activeRoads.length > 0) {
            const road = this._activeRoads[0];
            const roadZ = road.position.z; // 道路起始 Z（较大值）

            // 道路在角色后方很远了
            if (roadZ - playerZ > GameConfig.ROAD_RECYCLE_DISTANCE) {
                this._activeRoads.shift();
                PoolManager.instance.put(this._roadPrefabName, road);
            } else {
                break;
            }
        }
    }

    private _spawnOneRoad(): void {
        const container = this.roadContainer || this.node;
        const road = PoolManager.instance.get(this._roadPrefabName, container);
        if (!road) return;

        this._tempPos.set(0, 0, this._nextRoadZ);
        road.setPosition(this._tempPos);
        road.active = true;

        this._activeRoads.push(road);
        // 下一段在更远的 -Z 方向
        this._nextRoadZ -= GameConfig.ROAD_LENGTH;
    }

    private _clearAllRoads(): void {
        for (const road of this._activeRoads) {
            PoolManager.instance.put(this._roadPrefabName, road);
        }
        this._activeRoads = [];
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
