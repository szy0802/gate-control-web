// -----------------------------
// EMQX Cloud Web MQTT 控制网页
// 最终版：支持命令下发 + 状态回传
// -----------------------------

// MQTT 配置
const serverUrl = "wss://k0165917.ala.cn-hangzhou.emqxsl.cn:8084/mqtt";
const username = "gateweb";
const password = "12345678"; // 改成你当前真实密码
const clientId = "webclient-" + Math.random().toString(16).slice(2, 10);

// Topic
const topicCmd = "farm/gate/gate001/cmd";
const topicStatus = "farm/gate/gate001/status";

// 获取 DOM 元素
const btnConnect = document.getElementById("btnConnect");
const btnUp = document.getElementById("btnUp");
const btnStop = document.getElementById("btnStop");
const btnDown = document.getElementById("btnDown");
const connStatus = document.getElementById("connStatus");
const logBox = document.getElementById("log");

let client = null;

// 日志输出
function appendLog(msg) {
    const time = new Date().toLocaleTimeString();
    logBox.textContent += `[${time}] ${msg}\n`;
    logBox.scrollTop = logBox.scrollHeight;
}

// 设置按钮启用状态
function setControlButtons(enabled) {
    btnUp.disabled = !enabled;
    btnStop.disabled = !enabled;
    btnDown.disabled = !enabled;
}

// 连接 MQTT
function connectMqtt() {
    if (client && client.connected) {
        appendLog("已经连接，无需重复连接");
        return;
    }

    appendLog("开始连接 EMQX Cloud...");

    client = mqtt.connect(serverUrl, {
        clientId: clientId,
        username: username,
        password: password,
        clean: true,
        reconnectPeriod: 1000,
        connectTimeout: 10000,
        keepalive: 30
    });

    client.on("connect", function () {
        connStatus.textContent = "已连接";
        setControlButtons(true);
        appendLog("已成功连接 EMQX Cloud");

        // 订阅命令主题
        client.subscribe(topicCmd, { qos: 0 }, function (err) {
            if (err) {
                appendLog("命令主题订阅失败：" + err.message);
            } else {
                appendLog("已订阅命令主题：" + topicCmd);
            }
        });

        // 订阅状态主题
        client.subscribe(topicStatus, { qos: 0 }, function (err) {
            if (err) {
                appendLog("状态主题订阅失败：" + err.message);
            } else {
                appendLog("已订阅状态主题：" + topicStatus);
            }
        });
    });

    client.on("message", function (topic, message) {
        const text = message.toString();
        appendLog("收到 [" + topic + "]： " + text);

        if (topic === topicStatus) {
            try {
                const obj = JSON.parse(text);
                if (obj.status) {
                    appendLog("设备状态更新：" + obj.status);
                }
            } catch (e) {
                appendLog("状态消息不是标准 JSON");
            }
        }
    });

    client.on("reconnect", function () {
        connStatus.textContent = "重连中...";
        setControlButtons(false);
        appendLog("正在重连...");
    });

    client.on("error", function (err) {
        connStatus.textContent = "连接失败";
        setControlButtons(false);
        appendLog("MQTT 错误：" + err.message);
    });

    client.on("close", function () {
        connStatus.textContent = "未连接";
        setControlButtons(false);
        appendLog("MQTT 连接已断开");
    });

    client.on("offline", function () {
        connStatus.textContent = "离线";
        setControlButtons(false);
        appendLog("MQTT 客户端离线");
    });
}

// 发送命令
function publishCommand(action) {
    if (!client || !client.connected) {
        appendLog("MQTT 未连接，无法发送命令");
        return;
    }

    const payload = JSON.stringify({ action: action });

    client.publish(topicCmd, payload, { qos: 0, retain: false }, function (err) {
        if (err) {
            appendLog("发送失败：" + err.message);
        } else {
            appendLog(`发送命令：${action} -> ${topicCmd}`);
        }
    });
}

// 按钮事件
btnConnect.addEventListener("click", function () {
    connectMqtt();
});

btnUp.addEventListener("click", function () {
    publishCommand("up");
});

btnStop.addEventListener("click", function () {
    publishCommand("stop");
});

btnDown.addEventListener("click", function () {
    publishCommand("down");
});

// 页面初始状态
setControlButtons(false);
appendLog("页面已加载，点击“连接 EMQX”开始通信");