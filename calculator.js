/**
 * GPAForge - GPA Calculator Engine
 * 多规则 GPA 计算引擎
 */

class GPACalculator {
    constructor(config = {}) {
        this.config = {
            gpaScale: config.gpaScale || 4.0,
            mappingRule: config.mappingRule || 'standard',
            retakePolicy: config.retakePolicy || 'highest',
            passingGrade: config.passingGrade || 60,
            excludeFailed: config.excludeFailed || false
        };
    }
    
    /**
     * 分数转绩点
     */
    scoreToGradePoint(score) {
        const { gpaScale, mappingRule } = this.config;
        
        if (mappingRule === 'standard') {
            // 标准规则（分段）
            if (gpaScale === 4.0) {
                if (score >= 90) return 4.0;
                if (score >= 85) return 3.7;
                if (score >= 82) return 3.3;
                if (score >= 78) return 3.0;
                if (score >= 75) return 2.7;
                if (score >= 72) return 2.3;
                if (score >= 68) return 2.0;
                if (score >= 64) return 1.5;
                if (score >= 60) return 1.0;
                return 0;
            } else if (gpaScale === 4.3) {
                if (score >= 90) return 4.3;
                if (score >= 85) return 4.0;
                if (score >= 82) return 3.7;
                if (score >= 78) return 3.3;
                if (score >= 75) return 3.0;
                if (score >= 72) return 2.7;
                if (score >= 68) return 2.3;
                if (score >= 64) return 2.0;
                if (score >= 60) return 1.7;
                return 0;
            } else if (gpaScale === 5.0) {
                if (score >= 90) return 5.0;
                if (score >= 85) return 4.5;
                if (score >= 82) return 4.0;
                if (score >= 78) return 3.5;
                if (score >= 75) return 3.0;
                if (score >= 72) return 2.5;
                if (score >= 68) return 2.0;
                if (score >= 64) return 1.5;
                if (score >= 60) return 1.0;
                return 0;
            }
        } else if (mappingRule === 'linear') {
            // 线性映射
            if (score >= 60) {
                return ((score - 50) / 50) * gpaScale;
            }
            return 0;
        }
        
        return 0;
    }
    
    /**
     * 计算 GPA
     */
    calculate(courses) {
        const { retakePolicy, passingGrade, excludeFailed } = this.config;
        
        // 处理重修课程
        const processedCourses = this.handleRetakes(courses, retakePolicy);
        
        // 过滤课程
        let validCourses = processedCourses;
        if (excludeFailed) {
            validCourses = processedCourses.filter(c => c.score >= passingGrade);
        }
        
        // 计算加权 GPA
        let totalCredits = 0;
        let totalPoints = 0;
        let totalScoreWeighted = 0;
        let earnedCredits = 0;
        
        validCourses.forEach(course => {
            const gradePoint = this.scoreToGradePoint(course.score);
            const credits = parseFloat(course.credits);
            
            totalCredits += credits;
            totalPoints += gradePoint * credits;
            totalScoreWeighted += course.score * credits;
            
            if (course.score >= passingGrade) {
                earnedCredits += credits;
            }
        });
        
        const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
        const weightedScore = totalCredits > 0 ? totalScoreWeighted / totalCredits : 0;
        
        return {
            gpa: parseFloat(gpa.toFixed(3)),
            totalCredits: parseFloat(totalCredits.toFixed(1)),
            earnedCredits: parseFloat(earnedCredits.toFixed(1)),
            weightedScore: parseFloat(weightedScore.toFixed(1)),
            courseCount: validCourses.length
        };
    }
    
    /**
     * 处理重修课程
     */
    handleRetakes(courses, policy) {
        // 按课程名称分组
        const grouped = {};
        courses.forEach(course => {
            if (!grouped[course.name]) {
                grouped[course.name] = [];
            }
            grouped[course.name].push(course);
        });
        
        // 应用重修策略
        const result = [];
        Object.keys(grouped).forEach(name => {
            const instances = grouped[name];
            
            if (instances.length === 1) {
                result.push(instances[0]);
            } else {
                if (policy === 'highest') {
                    // 取最高分
                    const best = instances.reduce((a, b) => 
                        a.score > b.score ? a : b
                    );
                    result.push(best);
                } else if (policy === 'latest') {
                    // 取最后一个
                    result.push(instances[instances.length - 1]);
                } else if (policy === 'average') {
                    // 平均分
                    const avg = instances.reduce((sum, c) => sum + c.score, 0) / instances.length;
                    result.push({
                        ...instances[0],
                        score: Math.round(avg)
                    });
                } else if (policy === 'all') {
                    // 全部计入
                    result.push(...instances);
                }
            }
        });
        
        return result;
    }
    
    /**
     * 更新配置
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
    }
}

/**
 * 成绩单解析器
 */
class TranscriptParser {
    /**
     * 解析成绩单文本
     * 格式：课程名 学分 分数（每行一门）
     */
    static parse(text) {
        const lines = text.trim().split('\n').filter(line => line.trim());
        const courses = [];
        
        lines.forEach((line, index) => {
            const parts = line.trim().split(/\s+/);
            
            if (parts.length >= 3) {
                const name = parts.slice(0, -2).join(' ');
                const credits = parseFloat(parts[parts.length - 2]);
                const score = parseFloat(parts[parts.length - 1]);
                
                if (!isNaN(credits) && !isNaN(score)) {
                    courses.push({
                        id: Date.now() + index,
                        name,
                        credits,
                        score,
                        type: 'required',
                        isRetake: false
                    });
                }
            }
        });
        
        return courses;
    }
}

/**
 * 文件大小格式化
 */
function formatNumber(num, decimals = 1) {
    return num.toFixed(decimals);
}

/**
 * 下载 JSON
 */
function downloadJSON(data, filename = 'gpa-data.json') {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * 下载 CSV
 */
function downloadCSV(courses, filename = 'gpa-data.csv') {
    const headers = ['课程名称', '学分', '分数', '类型', '是否重修'];
    const rows = courses.map(c => [
        c.name,
        c.credits,
        c.score,
        c.type === 'required' ? '必修' : c.type === 'elective' ? '选修' : '通识',
        c.isRetake ? '是' : '否'
    ]);
    
    const csv = [headers, ...rows]
        .map(row => row.join(','))
        .join('\n');
    
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
