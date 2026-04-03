import { _decorator, Component, Node, Prefab, instantiate, NodePool } from 'cc';

const { ccclass, property } = _decorator;

/**
 * PoolManager - 对象池管理器（单例）
 * 统一管理所有预制体的对象池，避免频繁创建和销毁节点
 */
@ccclass('PoolManager')
export class PoolManager extends Component {

    private static _instance: PoolManager | null = null;

    public static get instance(): PoolManager {
        return PoolManager._instance!;
    }

    /** 对象池字典：key 为预制体名称 */
    private _poolMap: Map<string, NodePool> = new Map();

    /** 预制体缓存：key 为预制体名称 */
    private _prefabMap: Map<string, Prefab> = new Map();

    onLoad() {
        if (PoolManager._instance && PoolManager._instance !== this) {
            this.destroy();
            return;
        }
        PoolManager._instance = this;
    }

    onDestroy() {
        if (PoolManager._instance === this) {
            PoolManager._instance = null;
        }
        this.clearAll();
    }

    /**
     * 注册一个预制体到对象池
     * @param prefab 预制体资源
     * @param initCount 初始预创建数量
     */
    public registerPrefab(prefab: Prefab, initCount: number = 0): void {
        const name = prefab.name;
        if (this._poolMap.has(name)) {
            console.warn(`PoolManager: Prefab "${name}" already registered.`);
            return;
        }

        this._prefabMap.set(name, prefab);
        const pool = new NodePool(name);
        this._poolMap.set(name, pool);

        // 预创建
        for (let i = 0; i < initCount; i++) {
            const node = instantiate(prefab);
            pool.put(node);
        }
    }

    /**
     * 从对象池获取一个节点
     * @param nameOrPrefab 预制体名称或预制体资源
     * @param parent 可选的父节点
     * @returns 节点实例
     */
    public get(nameOrPrefab: string | Prefab, parent?: Node): Node | null {
        let name: string;
        let prefab: Prefab | undefined;

        if (typeof nameOrPrefab === 'string') {
            name = nameOrPrefab;
            prefab = this._prefabMap.get(name);
        } else {
            name = nameOrPrefab.name;
            prefab = nameOrPrefab;
            // 如果还没注册，自动注册
            if (!this._poolMap.has(name)) {
                this.registerPrefab(nameOrPrefab);
            }
        }

        const pool = this._poolMap.get(name);
        if (!pool) {
            console.warn(`PoolManager: Pool "${name}" not found.`);
            return null;
        }

        let node: Node;
        if (pool.size() > 0) {
            node = pool.get()!;
        } else {
            if (!prefab) {
                console.warn(`PoolManager: No prefab cached for "${name}", cannot create new instance.`);
                return null;
            }
            node = instantiate(prefab);
        }

        if (parent) {
            node.setParent(parent);
        }

        node.active = true;
        return node;
    }

    /**
     * 将节点归还到对象池
     * @param name 预制体名称
     * @param node 要归还的节点
     */
    public put(name: string, node: Node): void {
        let pool = this._poolMap.get(name);
        if (!pool) {
            pool = new NodePool(name);
            this._poolMap.set(name, pool);
        }
        node.removeFromParent();
        pool.put(node);
    }

    /**
     * 获取指定对象池的大小
     */
    public getPoolSize(name: string): number {
        const pool = this._poolMap.get(name);
        return pool ? pool.size() : 0;
    }

    /**
     * 清空指定对象池
     */
    public clearPool(name: string): void {
        const pool = this._poolMap.get(name);
        if (pool) {
            pool.clear();
        }
        this._poolMap.delete(name);
        this._prefabMap.delete(name);
    }

    /**
     * 清空所有对象池
     */
    public clearAll(): void {
        this._poolMap.forEach((pool) => {
            pool.clear();
        });
        this._poolMap.clear();
        this._prefabMap.clear();
    }
}
