/*
 * 医院知识库管理系统
 * 为AI写作提供医院相关信息查询和模板支持
 */

// 医院知识库
class HospitalKnowledgeBase {
    constructor() {
        this.hospitalInfo = {};
        this.departments = {};
        this.doctors = {};
        this.services = {};
        this.prices = {};
        this.policies = {};
        this.rawDocument = null; // 存储原始导入的文档
        this.loadKnowledgeBase();
    }

    // 加载知识库
    loadKnowledgeBase() {
        // 从localStorage加载保存的知识库
        const saved = localStorage.getItem('hospital_knowledge_base');
        if (saved) {
            const data = JSON.parse(saved);
            Object.assign(this, data);
        } else {
            // 初始化默认知识库
            this.initializeDefaultKnowledge();
        }
    }

    // 初始化默认知识库
    initializeDefaultKnowledge() {
        this.hospitalInfo = {
            name: '',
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
        };

        this.departments = {};

        this.services = {
            specialties: [],
            checkupPackages: {
                gynecology: [],
                obstetrics: [],
                urology: []
            }
        };

        this.policies = {
            discount: '',
            insurance: '',
            appointment: '',
            documents: ''
        };

        this.saveKnowledgeBase();
    }

    // 保存知识库
    saveKnowledgeBase() {
        const data = {
            hospitalInfo: this.hospitalInfo,
            departments: this.departments,
            doctors: this.doctors,
            services: this.services,
            prices: this.prices,
            policies: this.policies
        };
        localStorage.setItem('hospital_knowledge_base', JSON.stringify(data));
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
        Object.entries(this.hospitalInfo).forEach(([key, value]) => {
            if (value.toString().toLowerCase().includes(searchText)) {
                results.push({
                    type: 'hospital_info',
                    key: key,
                    value: value,
                    context: '医院基本信息'
                });
            }
        });

        // 搜索科室信息
        Object.entries(this.departments).forEach(([deptKey, dept]) => {
            if (typeof dept === 'object' && dept.name) {
                if (dept.name.toLowerCase().includes(searchText) || dept.description?.toLowerCase().includes(searchText)) {
                    results.push({
                        type: 'department',
                        key: deptKey,
                        value: dept,
                        context: '科室信息'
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

    // 清空所有知识库
    clearAll() {
        this.hospitalInfo = {};
        this.departments = {};
        this.doctors = {};
        this.services = {};
        this.prices = {};
        this.policies = {};
        this.saveKnowledgeBase();
        console.log('知识库已清空');
    }
}

// 创建全局知识库实例
window.hospitalKnowledgeBase = new HospitalKnowledgeBase();

// 导出供其他模块使用
window.HospitalKnowledgeBase = HospitalKnowledgeBase;
