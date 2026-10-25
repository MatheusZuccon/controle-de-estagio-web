import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Inject, Input, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';

@Component({
  standalone: true,
  imports: [MatDialogModule],
  template: `
    <h2 mat-dialog-title>Foto do estagiário</h2>
    <mat-dialog-content><img [src]="src" alt="Foto do estagiário"></mat-dialog-content>
    <mat-dialog-actions align="end"><button type="button" (click)="dialogRef.close()">Fechar</button></mat-dialog-actions>
  `,
  styles: [`
    :host { display: block; font-family: Arial, sans-serif; }
    h2 { color: #203a54; font: 600 20px Arial, sans-serif; }
    mat-dialog-content { display: flex; justify-content: center; }
    img { display: block; max-width: 100%; max-height: 60vh; object-fit: contain; }
    mat-dialog-actions { padding: 16px 24px 24px; }
    button { min-height: 38px; padding: 0 16px; border: 1px solid #062b4b; border-radius: 4px; background: #062b4b; color: white; font: 600 13px Arial, sans-serif; cursor: pointer; }
    button:focus-visible { outline: 3px solid #77a9d4; outline-offset: 2px; }
  `],
})
export class PhotoPreviewDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public src: string, public dialogRef: MatDialogRef<PhotoPreviewDialogComponent>) {}
}

@Component({
  standalone: true,
  imports: [MatDialogModule],
  template: `
    <h2 mat-dialog-title>Posicionar foto</h2>
    <mat-dialog-content>
      <p>Ajuste o enquadramento da foto na moldura.</p>
      <div class="crop"><img [src]="url" alt="Prévia do enquadramento" [style.width.%]="zoom * 100" [style.height.%]="zoom * 100" [style.object-position]="x + '% ' + y + '%'"></div>
      <label>Horizontal <input type="range" min="0" max="100" [value]="x" (input)="x = value($event)"></label>
      <label>Vertical <input type="range" min="0" max="100" [value]="y" (input)="y = value($event)"></label>
      <label>Ampliação <input type="range" min="1" max="3" step="0.1" [value]="zoom" (input)="zoom = value($event)"></label>
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button type="button" (click)="cancel()">Cancelar</button><button type="button" (click)="confirm()">Usar foto</button></mat-dialog-actions>
  `,
  styles: [`
    :host { font-family: Arial, sans-serif; } .crop { position: relative; width: 180px; height: 240px; overflow: hidden; margin: 16px auto; background: #e8edf1; }
    .crop img { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); object-fit: cover; }
    label { display: flex; align-items: center; gap: 12px; margin: 12px 0; } input { flex: 1; }
    button { padding: 9px 14px; cursor: pointer; }
  `],
})
export class PhotoCropDialogComponent {
  url: string; x = 50; y = 50; zoom = 1;
  constructor(@Inject(MAT_DIALOG_DATA) public file: File, private ref: MatDialogRef<PhotoCropDialogComponent>) { this.url = URL.createObjectURL(file); }
  value(event: Event): number { return Number((event.target as HTMLInputElement).value); }
  cancel(): void { this.ref.close(); }
  confirm(): void {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 800;
      const context = canvas.getContext('2d'); if (!context) return;
      const scale = Math.max(canvas.width / image.width, canvas.height / image.height) * this.zoom;
      const width = image.width * scale, height = image.height * scale;
      context.drawImage(image, (canvas.width * this.zoom - width) * this.x / 100 + canvas.width * (1 - this.zoom) / 2, (canvas.height * this.zoom - height) * this.y / 100 + canvas.height * (1 - this.zoom) / 2, width, height);
      canvas.toBlob(blob => { if (blob) this.ref.close(new File([blob], 'foto-estagiario.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.9);
    };
    image.src = this.url;
  }
  ngOnDestroy(): void { URL.revokeObjectURL(this.url); }
}

@Component({
  selector: 'app-photo-frame',
  standalone: true,
  imports: [CommonModule, MatMenuModule],
  template: `
    <input #photoInput type="file" accept="image/*" hidden (change)="selectPhoto($event)">
    <button type="button" class="frame" [attr.aria-label]="src ? (allowChange ? 'Opções da foto do estagiário' : 'Visualizar foto do estagiário') : (allowChange ? 'Adicionar foto do estagiário' : 'Sem foto cadastrada')" [disabled]="!src && !allowChange"
      [matMenuTriggerFor]="src && allowChange ? photoMenu : null" (click)="src && !allowChange ? viewPhoto() : (!src && allowChange && photoInput.click())">
      <img *ngIf="src; else placeholder" [src]="src" alt="">
      <ng-template #placeholder><span *ngIf="allowChange; else empty" class="plus" aria-hidden="true">+</span><ng-template #empty><span class="empty">Sem foto</span></ng-template></ng-template>
    </button>
    <mat-menu #photoMenu="matMenu" class="photo-action-menu">
      <button mat-menu-item type="button" (click)="viewPhoto()">Visualizar foto</button>
      <button mat-menu-item type="button" (click)="photoInput.click()">Alterar foto</button>
    </mat-menu>
  `,
  styles: [`
    :host { display: inline-block; }
    .frame { display: grid; place-items: center; width: 108px; aspect-ratio: 3 / 4; overflow: hidden; padding: 0; border: 1px dashed #a5b7c6; border-radius: 5px; background: #f8fafc; cursor: pointer; }
    .frame:focus-visible { outline: 3px solid #77a9d4; outline-offset: 2px; }
    .frame:hover { border-color: #062b4b; background: #f0f6fb; }
    img { display: block; width: 100%; height: 100%; object-fit: contain; }
    .frame:disabled { cursor: default; }
    .empty { color: #728496; font: 11px Arial, sans-serif; }
    .plus { display: grid; place-items: center; width: 36px; height: 36px; border: 1px solid #a5b7c6; border-radius: 50%; color: #062b4b; font: 300 26px/1 Arial, sans-serif; }
  `],
})
export class PhotoFrameComponent {
  @Input() src = '';
  @Input() allowChange = true;
  @Output() photoSelected = new EventEmitter<File>();
  constructor(private dialog: MatDialog) {}
  selectPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.dialog.open(PhotoCropDialogComponent, { data: file, width: '460px', maxWidth: 'calc(100vw - 32px)' }).afterClosed().subscribe((cropped?: File) => { if (cropped) this.photoSelected.emit(cropped); });
    input.value = '';
  }
  viewPhoto(): void {
    if (this.src) this.dialog.open(PhotoPreviewDialogComponent, { data: this.src, width: '560px', maxWidth: 'calc(100vw - 32px)', maxHeight: '90vh', autoFocus: 'button' });
  }
}
