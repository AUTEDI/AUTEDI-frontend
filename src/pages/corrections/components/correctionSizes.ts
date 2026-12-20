/*
 * 첨삭 화면(업로드·검토) 크기. 디자인(1440×900) 값은 높이 652px, 오른쪽 패널 400px, 입력칸·토글 240px이다.
 * 글자·간격 토큰처럼 1440 기준 비율로 늘고 준다(src/index.css 참고).
 * 사진 좌표가 틀어지지 않도록 transform: scale/zoom은 쓰지 않고 상자 크기만 바꾼다. 캔버스는 상자 크기에 맞춰 사진을 다시 그린다.
 */

/** 사진·업로드 영역과 오른쪽 패널을 담는 줄의 높이. 폭(1440 기준)과 높이(900 기준) 중 작은 쪽을 따른다. */
export const WORKSPACE_HEIGHT_CLASS = 'h-[clamp(480px,min(45.28vw,72.44dvh),820px)]'

/** 오른쪽 패널 폭 */
export const SIDE_PANEL_WIDTH_CLASS = 'w-[clamp(320px,27.78vw,480px)]'

/**
 * 오른쪽 패널 안 입력칸·토글을 감싸는 칸. 이름표 옆 남은 폭을 채우되 1440 기준 240px 비율까지만 커진다.
 * ml-auto로 오른쪽에 붙여, 입력칸과 토글의 오른쪽 끝이 페이지 오른쪽 여백 선에 함께 맞는다.
 * 고정 240px이면 패널이 좁아질 때 오른쪽이 잘리고 이름표가 토글에 가려진다.
 */
export const FIELD_SLOT_CLASS = 'ml-auto min-w-0 flex-1 max-w-[clamp(180px,16.667vw,300px)]'

/** 입력칸 이름표 폭(디자인 100px) */
export const FIELD_LABEL_WIDTH_CLASS = 'w-[clamp(75px,6.944vw,125px)]'
