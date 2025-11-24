import { NcaLayerStatus } from '../types';

class NcaLayerService {
  private socket: WebSocket | null = null;
  private statusChangeCallback: ((status: NcaLayerStatus) => void) | null = null;
  private messageCallback: ((data: any) => void) | null = null;
  private connectAttempt = 0;
  private readonly WS_URL = 'wss://127.0.0.1:13579/';

  constructor() {
    this.connect();
  }

  public setStatusCallback(callback: (status: NcaLayerStatus) => void) {
    this.statusChangeCallback = callback;
    this.notifyStatus();
  }

  private notifyStatus() {
    if (!this.statusChangeCallback) return;

    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.statusChangeCallback(NcaLayerStatus.CONNECTED);
    } else if (this.socket && this.socket.readyState === WebSocket.CONNECTING) {
      this.statusChangeCallback(NcaLayerStatus.CONNECTING);
    } else {
      this.statusChangeCallback(NcaLayerStatus.DISCONNECTED);
    }
  }

  public connect() {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
        return;
    }

    if (this.statusChangeCallback) this.statusChangeCallback(NcaLayerStatus.CONNECTING);

    try {
      this.socket = new WebSocket(this.WS_URL);

      this.socket.onopen = () => {
        console.log('NCALayer Connected');
        this.connectAttempt = 0;
        this.notifyStatus();
      };

      this.socket.onclose = (event) => {
        if (event.wasClean) {
          console.log(`NCALayer Connection closed cleanly, code=${event.code} reason=${event.reason}`);
        } else {
          console.warn('NCALayer Connection died');
        }
        this.socket = null;
        this.notifyStatus();
        
        // Попытка переподключения
        if (this.connectAttempt < 20) { 
             this.connectAttempt++;
             setTimeout(() => this.connect(), 3000);
        }
      };

      this.socket.onerror = (error) => {
        console.error('NCALayer WebSocket Error');
        // Не передаем объект события error напрямую в колбэки, чтобы избежать [object Object]
        if (this.statusChangeCallback) this.statusChangeCallback(NcaLayerStatus.ERROR);
      };

      this.socket.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);
            if (this.messageCallback) {
              this.messageCallback(data);
            } else {
                console.log("NCALayer Unhandled Message:", data);
            }
        } catch (e) {
            console.error("Error parsing NCALayer message:", e);
        }
      };
    } catch (e) {
      console.error("NCALayer Init Error:", e);
      if (this.statusChangeCallback) this.statusChangeCallback(NcaLayerStatus.ERROR);
    }
  }

  public get isConnected(): boolean {
      return this.socket !== null && this.socket.readyState === WebSocket.OPEN;
  }

  public async signBase64(base64Data: string): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
        reject(new Error('NCALayer не подключен. Убедитесь, что приложение NCALayer запущено и иконка стала цветной.'));
        return;
      }

      const request = {
        "module": "kz.gov.pki.knca.commonUtils",
        "method": "createCAdESFromBase64",
        "args": [
          "CMS",
          "SIGNATURE",
          base64Data,
          true
        ]
      };

      // Сохраняем callback для обработки ответа
      this.messageCallback = (response: any) => {
        this.messageCallback = null; // Очищаем callback после использования

        if (!response) {
            reject(new Error('Пустой ответ от NCALayer.'));
            return;
        }

        if (response.responseObject) {
          resolve(response.responseObject);
        } else {
          // Обработка ошибок от NCALayer
          if (response.code === "500") {
             reject(new Error('Действие отменено пользователем или ошибка NCALayer.'));
          } else {
             const msg = response.message || response.code || 'Неизвестная ошибка NCALayer';
             reject(new Error(`Ошибка NCALayer: ${msg}`));
          }
        }
      };

      try {
        this.socket.send(JSON.stringify(request));
      } catch (err) {
        this.messageCallback = null;
        reject(new Error('Ошибка отправки данных в WebSocket.'));
      }
    });
  }
}

export const ncaLayerService = new NcaLayerService();