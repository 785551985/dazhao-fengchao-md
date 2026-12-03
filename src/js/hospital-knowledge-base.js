/*
 * 医院/企业多主体知识库管理系统
 * 支持无限多主体/多医院独立配置与实时一键切换
 */

class HospitalKnowledgeBase {
    constructor() {
        this.hospitalInfo = {};
        this.departments = {};
        this.doctors = {};
        this.services = {};
        this.prices = {};
        this.policies = {};
        this.rawDocument = null; // 存储原始导入的文档

        this.profiles = {};
        this.activeProfileId = 'default';

        this.loadKnowledgeBase();
    }

    // 辅助初始化干净的结构
    getDefaultDataStructure() {
        return {
            hospitalInfo: {
                name: '',
                industryType: '',
                coreBusiness: '',
                targetAudience: '',
                slogan: '',
                address: '',
                phone: '',
                website: '',
                workingHours: '',
                emergencyHours: '',
                transportation: '',
                type: '',
                level: '',
                features: []
            },
            departments: {},
            doctors: {},
            services: {
                specialties: [],
                checkupPackages: { gynecology: [], obstetrics: [], urology: [] }
            },
            prices: {},
            policies: { discount: '', insurance: '', appointment: '', documents: '' }
        };
    }

    // 加载所有主体方案并恢复当前激活方案
    loadKnowledgeBase() {
        try {
            const savedProfilesStr = localStorage.getItem('hospital_knowledge_profiles');
            const savedActiveId = localStorage.getItem('active_hospital_profile_id');
            const oldSingleSaved = localStorage.getItem('hospital_knowledge_base');

            if (savedProfilesStr) {
                this.profiles = JSON.parse(savedProfilesStr);
            } else if (oldSingleSaved) {
                // 向后平滑迁移：将旧的单主体平滑迁移为默认主体
                const oldData = JSON.parse(oldSingleSaved);
                const hospitalName = (oldData.hospitalInfo && oldData.hospitalInfo.name) ? oldData.hospitalInfo.name : '默认主体';
                this.profiles = {
                    'default': {
                        id: 'default',
                        name: hospitalName,
                        createdAt: Date.now(),
                        data: oldData
                    }
                };
            } else {
                // 初始化默认空主体
                this.profiles = {
                    'default': {
                        id: 'default',
                        name: '默认主体',
                        createdAt: Date.now(),
                        data: this.getDefaultDataStructure()
                    }
                };
            }

            // 确定当前使用的 activeProfileId
            if (savedActiveId && this.profiles[savedActiveId]) {
                this.activeProfileId = savedActiveId;
            } else {
                const keys = Object.keys(this.profiles);
                this.activeProfileId = keys.length > 0 ? keys[0] : 'default';
            }

            // 载入当前选中的主体数据
            const activeProfile = this.profiles[this.activeProfileId];
            if (activeProfile && activeProfile.data) {
                Object.assign(this, activeProfile.data);
            } else {
                this.initializeDefaultKnowledge();
            }

            // 智能修复：如果初始时为“默认主体”，且已填有具体的机构/企业名称，自动同步显示名称
            if (this.hospitalInfo && this.hospitalInfo.name && this.hospitalInfo.name.trim()) {
                const cleanName = this.hospitalInfo.name.trim();
                if (activeProfile && (activeProfile.name === '默认主体' || activeProfile.name === '未命名主体')) {
                    activeProfile.name = cleanName;
                }
            }

            this.saveKnowledgeBase();
        } catch (e) {
            console.error('加载多主体知识库失败，已重置为默认值:', e);
            this.initializeDefaultKnowledge();
        }
    }

    // 初始化默认知识库数据
    initializeDefaultKnowledge() {
        const defaultData = this.getDefaultDataStructure();
        Object.assign(this, defaultData);
        if (!this.profiles[this.activeProfileId]) {
            this.profiles[this.activeProfileId] = {
                id: this.activeProfileId,
                name: '默认主体',
                createdAt: Date.now(),
                data: defaultData
            };
        }
        this.saveKnowledgeBase();
    }

    // 保存当前选中的主体知识库到全量结构中
    saveKnowledgeBase() {
        const data = {
            hospitalInfo: this.hospitalInfo || {},
            departments: this.departments || {},
            doctors: this.doctors || {},
            services: this.services || {},
            prices: this.prices || {},
            policies: this.policies || {}
        };

        if (!this.profiles[this.activeProfileId]) {
            this.profiles[this.activeProfileId] = {
                id: this.activeProfileId,
                name: (this.hospitalInfo && this.hospitalInfo.name) ? this.hospitalInfo.name.trim() : '默认主体',
                createdAt: Date.now(),
                data: data
            };
        } else {
            this.profiles[this.activeProfileId].data = data;
            if (this.hospitalInfo && this.hospitalInfo.name && this.hospitalInfo.name.trim()) {
                this.profiles[this.activeProfileId].name = this.hospitalInfo.name.trim();
            }
        }

        // 保存全部方案列表与当前激活 ID
        localStorage.setItem('hospital_knowledge_profiles', JSON.stringify(this.profiles));
        localStorage.setItem('active_hospital_profile_id', this.activeProfileId);
        // 保留旧字段兼容性
        localStorage.setItem('hospital_knowledge_base', JSON.stringify(data));
    }

    // 获取所有可用方案列表
    getProfiles() {
        return Object.values(this.profiles).map(p => {
            const displayName = p.name || (p.data && p.data.hospitalInfo && p.data.hospitalInfo.name) || '未命名主体';
            return {
                id: p.id,
                name: displayName,
                isCurrent: p.id === this.activeProfileId
            };
        });
    }

    // 获取当前生效的方案 ID
    getActiveProfileId() {
        return this.activeProfileId;
    }

    // 切换到指定的主体方案
    switchProfile(profileId, skipSaveOld = false) {
        if (!this.profiles[profileId]) {
            console.warn(`方案 ${profileId} 不存在`);
            return false;
        }

        // 1. 如果旧方案存在且无需跳过，保存当前方案修改
        if (!skipSaveOld && this.profiles[this.activeProfileId]) {
            this.saveKnowledgeBase();
        }

        // 2. 切换当前活跃 ID 并同步结构
        this.activeProfileId = profileId;
        const targetProfile = this.profiles[profileId];
        const targetData = targetProfile.data || this.getDefaultDataStructure();

        this.hospitalInfo = targetData.hospitalInfo || {};
        this.departments = targetData.departments || {};
        this.doctors = targetData.doctors || {};
        this.services = targetData.services || {};
        this.prices = targetData.prices || {};
        this.policies = targetData.policies || {};

        this.saveKnowledgeBase();
        this.notifyProfileChanged(profileId);
        return true;
    }

    // 跨 iframe 框架安全广播主体方案变更通知
    notifyProfileChanged(profileId) {
        const detail = { profileId, profile: this.profiles[profileId] };
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('hospital_profile_changed', { detail }));
            if (window.parent && window.parent !== window) {
                try {
                    window.parent.dispatchEvent(new CustomEvent('hospital_profile_changed', { detail }));
                    if (typeof window.parent.renderTopbarProfileSelector === 'function') {
                        window.parent.renderTopbarProfileSelector();
                    }
                } catch (e) {
                    console.error('无法向上通知 parent window 框架事件:', e);
                }
            }
        }
    }

    // 新建主体方案
    createProfile(name) {
        const newId = 'profile_' + Date.now();
        const profileName = name && name.trim() ? name.trim() : '新主体方案';
        const newStructure = this.getDefaultDataStructure();
        newStructure.hospitalInfo.name = profileName;

        this.profiles[newId] = {
            id: newId,
            name: profileName,
            createdAt: Date.now(),
            data: newStructure
        };

        this.switchProfile(newId);
        return newId;
    }

    // 重命名当前/指定主体方案
    renameProfile(profileId, newName) {
        const targetId = profileId || this.activeProfileId;
        if (!this.profiles[targetId] || !newName || !newName.trim()) return false;

        const cleanName = newName.trim();
        this.profiles[targetId].name = cleanName;
        if (targetId === this.activeProfileId && this.hospitalInfo) {
            this.hospitalInfo.name = cleanName;
        }
        this.saveKnowledgeBase();
        this.notifyProfileChanged(targetId);
        return true;
    }

    // 删除主体方案
    deleteProfile(profileId) {
        if (!this.profiles[profileId]) return false;

        const keys = Object.keys(this.profiles);

        if (keys.length <= 1) {
            // 当删除当前唯一方案时，重置清空为默认主体方案，确保删除动作 100% 成功
            this.profiles = {
                'default': {
                    id: 'default',
                    name: '默认主体',
                    createdAt: Date.now(),
                    data: this.getDefaultDataStructure()
                }
            };
            this.activeProfileId = 'default';
            Object.assign(this, this.getDefaultDataStructure());
            this.saveKnowledgeBase();
            this.notifyProfileChanged('default');
            return true;
        }

        delete this.profiles[profileId];

        if (this.activeProfileId === profileId) {
            const remainingKeys = Object.keys(this.profiles);
            // 切换方案时跳过保存已删除方案，防止复活
            this.switchProfile(remainingKeys[0], true);
        } else {
            this.saveKnowledgeBase();
            this.notifyProfileChanged(this.activeProfileId);
        }
        return true;
    }

    // 查询医院基本信息
    getHospitalInfo() {
        return this.hospitalInfo;
    }

    // 查询科室信息
    getDepartmentInfo(departmentKey) {
        return this.departments[departmentKey] || null;
    }

    // 查询所有科室
    getAllDepartments() {
        return this.departments;
    }

    // 查询服务信息
    getServices() {
        return this.services;
    }

    // 查询价格信息
    getPrices(category = null) {
        if (category) {
            return this.services.checkupPackages[category] || [];
        }
        return this.services.checkupPackages;
    }

    // 查询政策信息
    getPolicies() {
        return this.policies;
    }

    // 智能搜索
    search(keyword) {
        const results = [];
        const searchText = keyword.toLowerCase();

        // 搜索医院信息
        Object.entries(this.hospitalInfo || {}).forEach(([key, value]) => {
            if (value && value.toString().toLowerCase().includes(searchText)) {
                results.push({
                    type: 'hospital_info',
                    key: key,
                    value: value,
                    context: '医院/企业基本信息'
                });
            }
        });

        // 搜索科室信息
        Object.entries(this.departments || {}).forEach(([deptKey, dept]) => {
            if (typeof dept === 'object' && dept.name) {
                if (dept.name.toLowerCase().includes(searchText) || dept.description?.toLowerCase().includes(searchText)) {
                    results.push({
                        type: 'department',
                        key: deptKey,
                        value: dept,
                        context: '业务/科室信息'
                    });
                }
            }
        });

        // 搜索服务信息
        this.services.specialties?.forEach((service) => {
            if (service.toLowerCase().includes(searchText)) {
                results.push({
                    type: 'service',
                    value: service,
                    context: '特色服务'
                });
            }
        });

        return results;
    }

    // 更新知识库
    updateKnowledgeBase(section, data) {
        if (this[section]) {
            this[section] = { ...this[section], ...data };
            this.saveKnowledgeBase();
            return true;
        }
        return false;
    }

    // 获取所有数据
    getAllData() {
        return {
            hospitalInfo: this.hospitalInfo,
            departments: this.departments,
            doctors: this.doctors,
            services: this.services,
            prices: this.prices,
            policies: this.policies
        };
    }

    // 清空当前激活主体数据
    clearAll() {
        const emptyStructure = this.getDefaultDataStructure();
        Object.assign(this, emptyStructure);
        this.saveKnowledgeBase();
        console.log('当前主体知识库数据已重置');
    }
}

// 创建全局知识库实例
window.hospitalKnowledgeBase = new HospitalKnowledgeBase();

// 导出供其他模块使用
window.HospitalKnowledgeBase = HospitalKnowledgeBase;
