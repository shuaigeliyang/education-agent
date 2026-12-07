/**
 * 意图识别测试语料库
 * 标签：database(数据查询) | document(政策文档) | form_generate(表单生成)
 *       | form_list(表单列表) | chat(普通聊天)
 * 弹性标签 flex: ['a','b'] 表示多个可接受答案（真实歧义）
 */

export const CASES = [
  // ============ database：个人数据查询 ============
  ['我的成绩怎么样', 'database'],
  ['查一下我的成绩', 'database'],
  ['我这学期考了多少分', 'database'],
  ['我有没有挂科', 'database'],
  ['我的挂科记录', 'database'],
  ['我挂了几科', 'database'],
  ['我的课表', 'database'],
  ['我这学期有哪些课', 'database'],
  ['我修了多少学分', 'database'],
  ['还差多少学分毕业', 'database'],
  ['我的绩点是多少', 'database'],
  ['我的GPA', 'database'],
  ['我的排名', 'database'],
  ['我在哪个班', 'database'],
  ['我的班级信息', 'database'],
  ['我们班有哪些同学', 'database'],
  ['我们班的同学都是谁', 'database'],
  ['全班同学名单', 'database'],
  ['班上有哪些人', 'database'],
  ['班级成员有哪些', 'database'],
  ['我的学号是多少', 'database'],
  ['我的辅导员是谁', 'database'],
  ['我的班主任是谁', 'database'],
  ['我的个人信息', 'database'],
  ['帮我查成绩', 'database'],
  ['帮我看看课表', 'database'],
  ['我教的班级有哪些', 'database'],
  ['我授课的课程', 'database'],
  ['我们班的成绩怎么样', 'database'],
  ['学校有多少学生', 'database'],
  ['有多少个学院', 'database'],
  ['有哪些专业', 'database'],
  ['计算机学院有多少个班', 'database'],

  // ============ document：政策文档问答 ============
  ['挂科了怎么办', 'document'],
  ['挂科怎么办', 'document'],
  ['补考怎么申请', 'document'],
  ['重修费用是多少', 'document'],
  ['缓考怎么办理', 'document'],
  ['请假的流程是什么', 'document'],
  ['旷课多少学时会受处分', 'document'],
  ['考试作弊会怎么处理', 'document'],
  ['什么情况会被开除学籍', 'document'],
  ['奖学金评定条件是什么', 'document'],
  ['助学金怎么申请', 'document'],
  ['助学贷款有什么政策', 'document'],
  ['休学最长能休多久', 'document'],
  ['复学需要什么手续', 'document'],
  ['转专业要什么条件', 'document'],
  ['提前毕业需要什么条件', 'document'],
  ['学位授予条件是什么', 'document'],
  ['英语四级和学位挂钩吗', 'document'],
  ['论文查重率要求是多少', 'document'],
  ['违纪处分有哪几种', 'document'],
  ['宿舍管理规定是什么', 'document'],
  ['住宿调换怎么办理', 'document'],
  ['学生手册里请假怎么规定', 'document'],
  ['根据学生手册重修怎么办理', 'document'],
  ['我们班有人作弊怎么办', 'document'],
  ['重修会影响学位吗', 'document'],
  ['补考没过会怎么样', 'document'],
  ['选课是怎么选的', 'document'],
  ['退学的条件有哪些', 'document'],
  ['贫困生认定怎么申请', 'document'],

  // ============ form_generate：表单生成 ============
  ['帮我下载缓考申请表', 'form_generate'],
  ['我要一份休学申请表', 'form_generate'],
  ['生成奖学金申请表', 'form_generate'],
  ['给我一份转专业申请表', 'form_generate'],
  ['下载成绩单', 'form_generate'],
  ['我需要请假申请表', 'form_generate'],
  ['帮我生成在读证明', 'form_generate'],

  // ============ form_list：表单列表 ============
  ['有哪些表单', 'form_list'],
  ['表单列表', 'form_list'],
  ['能下载什么表单', 'form_list'],
  ['表单下载', 'form_list'],

  // ============ chat：闲聊/情绪/陈述 ============
  ['你好', 'chat'],
  ['谢谢你', 'chat'],
  ['你是谁', 'chat'],
  ['你能干什么', 'chat'],
  ['学校食堂哪个窗口好吃', 'chat'],
  ['最近好累啊', 'chat'],
  ['压力好大怎么办啊', 'chat'],
  ['讲个笑话', 'chat'],
  ['今天天气怎么样', 'chat'],
  ['我挂科了好难过', 'chat'],
  ['你觉得我们学校怎么样', 'chat'],
  ['陪我聊聊天', 'chat'],
  ['晚上吃什么好', 'chat'],
  ['你是AI吗', 'chat'],

  // ============ flex：真实歧义，多个答案可接受 ============
  ['我怎么才能拿到奖学金', ['document', 'database']],       // 政策 or 个人资格
  ['查一下学校关于请假的规定', ['document', 'database']],    // "查一下"但目标是规定
  ['我们学校有多少门课程', ['database']],                     // (纯database，防呆)
  ['缓考申请表', ['form_generate', 'form_list']],            // 只说表名，两种都合理
  ['我怎样才能毕业', ['document', 'chat']],                   // 泛咨询
];
