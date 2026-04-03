import { _decorator, Component, Node, Prefab, Vec3 } from 'cc';
import { GameConfig, ObstacleType, LaneIndex } from '../utils/Constants';
import { GameEvent } from '../utils/EventDef';
import { GameManager, eventBus } from '../manager/GameManager';
import { PoolManager } from '../manager/PoolManager';

const { ccclass, property } = _decorator;

/**
 * ObstacleManager - 障碍物管理器
 * 障碍物沿 -Z 方向生成
 */
@ccclass('ObstacleManager')
export class ObstacleManager extends Component {

    @property(Prefab)
    lowObstaclePrefab: Prefab | null = null;

    @property(Prefab)
    highObstaclePrefab: Prefab | null = null;

    @property(Node)
    playerNode: Node | null = null;

    @property(Node)
    obstacleContainer: Node | null = null;

    private _activeObstacles: { node: Node; prefabName: string }[] = [];
    /** 下一组障碍物的 Z 坐标（负方向） */
    private _nextObstacleZ: number = 0;
    private _safeDistance: number = 30;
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
        if (this.lowObstaclePrefab) {
            PoolManager.instance.registerPrefab(this.lowObstaclePrefab, GameConfig.POOL_INIT_SIZE_OBSTACLE);
        }
        if (this.highObstaclePrefab) {
            PoolManager.instance.registerPrefab(this.highObstaclePrefab, GameConfig.POOL_INIT_SIZE_OBSTACLE);
        }
        this._clearAll();
        // 从角色前方安全距离处开始（-Z 方向）
        this._nextObstacleZ = -this._safeDistance;
    }

    public reset(): void {
        this._clearAll();
        this._nextObstacleZ = -this._safeDistance;
    }

    private _spawnAhead(playerZ: number): void {
        const spawnDistance = GameConfig.ROAD_SPAWN_DISTANCE;
        // playerZ 是负数，_nextObstacleZ 也是负数
        while (playerZ - this._nextObstacleZ < spawnDistance) {
            this._spawnObstacleGroup(this._nextObstacleZ);

            const difficulty = GameManager.instance.difficulty;
            const minGap = GameConfig.OBSTACLE_MIN_GAP;
            const maxGap = GameConfig.OBSTACLE_MAX_GAP;
            const gap = maxGap - (maxGap - minGap) * difficulty;
            // 向 -Z 方向推进
            this._nextObstacleZ -= gap;
        }
    }

    private _recycleBehind(playerZ: number): void {
        const recycleDistance = GameConfig.ROAD_RECYCLE_DISTANCE;
        while (this._activeObstacles.length > 0) {
            const obstacle = this._activeObstacles[0];
            // 障碍物在角色后方（+Z 方向）很远
            if (obstacle.node.position.z - playerZ > recycleDistance) {
                this._activeObstacles.shift();
                PoolManager.instance.put(obstacle.prefabName, obstacle.node);
            } else {
                break;
            }
        }
    }

    private _spawnObstacleGroup(z: number): void {
        const difficulty = GameManager.instance.difficulty;
        const lanes = [LaneIndex.LEFT, LaneIndex.CENTER, LaneIndex.RIGHT];
        const safeLaneIdx = Math.floor(Math.random() * 3);

        for (let i = 0; i < lanes.length; i++) {
            if (i === safeLaneIdx) continue;
            if (Math.random() > difficulty) continue;

            const lane = lanes[i];
            const type = this._randomObstacleType();
            this._spawnOneObstacle(lane, z, type);
        }
    }

    private _spawnOneObstacle(lane: LaneIndex, z: number, type: ObstacleType): void {
        let prefab: Prefab | null = null;
        switch (type) {
            case ObstacleType.LOW: prefab = this.lowObstaclePrefab; break;
            case ObstacleType.HIGH: prefab = this.highObstaclePrefab; break;
            default: prefab = this.lowObstaclePrefab; break;
        }
        if (!prefab) return;

        const container = this.obstacleContainer || this.node;
        const node = PoolManager.instance.get(prefab, container);
        if (!node) return;

        const x = lane * GameConfig.LANE_WIDTH;
        this._tempPos.set(x, 0, z);
        node.setPosition(this._tempPos);
        node.active = true;

        this._activeObstacles.push({ node, prefabName: prefab.name });
    }

    private _randomObstacleType(): ObstacleType {
        return Math.random() < 0.6 ? ObstacleType.LOW : ObstacleType.HIGH;
    }

    private _clearAll(): void {
        for (const obstacle of this._activeObstacles) {
            PoolManager.instance.put(obstacle.prefabName, obstacle.node);
        }
        this._activeObstacles = [];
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
