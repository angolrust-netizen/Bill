
export interface BookletPage {
  id: number;
  title: string;
  content: React.ReactNode;
}

export enum Scenario {
  GIFT = 'PRIVATE GIFT',
  SALON = 'PRIVATE SALON',
  ROOM = 'PRIVATE ROOM MOSCOW'
}
